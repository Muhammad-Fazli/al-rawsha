<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Filament\Pages\Analytics;
use App\Filament\Widgets\Analytics\ActivityChart;
use App\Filament\Widgets\Analytics\HardWords;
use App\Filament\Widgets\Analytics\LearnerStats;
use App\Filament\Widgets\Analytics\LessonReport;
use App\Filament\Widgets\Analytics\SavedWords;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\User;
use App\Services\Analytics\AnalyticsPeriod;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Livewire\Livewire;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class AnalyticsPageTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private User $admin;

    private User $learner;

    private Lesson $lesson;

    private Item $hello;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo(CarbonImmutable::parse('2026-12-05 10:00:00', 'UTC'));
        $this->importFixture();
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
        $this->learner = User::factory()->create();
        $this->lesson = Lesson::where('number', 1)->sole();
        $this->hello = Item::where('public_id', '101abc')->sole();
    }

    private function url(): string
    {
        return Analytics::getUrl();
    }

    public function test_admin_opens_the_page_and_sees_its_headings(): void
    {
        $this->actingAs($this->admin)->get($this->url())->assertOk()
            ->assertSee('آمار')
            ->assertSee('بازه‌ی زمانی')
            ->assertSee('7 روز اخیر');

        $this->get('/'.config('admin.path'))->assertSee($this->url(), false);
    }

    public function test_native_cannot_open_or_see_the_page(): void
    {
        $this->actingAs(User::factory()->panelRole(PanelRole::Native)->create());

        $this->get($this->url())->assertForbidden();
        $this->get('/'.config('admin.path'))->assertOk()->assertDontSee($this->url(), false);
    }

    public function test_the_page_filter_reaches_the_widgets(): void
    {
        $this->actingAs($this->admin);

        Livewire::test(Analytics::class)
            ->assertFormSet(['period' => AnalyticsPeriod::default()->length], 'filtersForm')
            ->fillForm(['period' => 7], 'filtersForm')
            ->assertSet('filters.period', 7);
    }

    public function test_stats_show_the_figures_and_follow_the_period(): void
    {
        $this->actingAs($this->admin);
        User::factory()->create(['created_at' => now()->subDays(20)]);
        $this->review($this->hello, 'know', '2026-12-05');
        $this->review($this->hello, 'know', '2026-11-10');
        DB::table('activity_days')->insert(['user_id' => $this->learner->id, 'day' => '2026-12-05', 'reviews' => 1]);

        $week = Livewire::test(LearnerStats::class, ['pageFilters' => ['period' => 7]]);
        $week->assertSee('کاربران جدید')->assertSee('فعال امروز')->assertSee('مشترکین فعال')->assertSee('مرور لایتنر')
            ->assertSee('تا همین لحظه')->assertSee('در 7 روز اخیر');
        $this->assertSame(1, $this->statValue($week, 'مرور لایتنر'));

        $month = Livewire::test(LearnerStats::class, ['pageFilters' => ['period' => 30]]);
        $this->assertSame(2, $this->statValue($month, 'مرور لایتنر'));
        $this->assertSame(2, $this->statValue($month, 'کاربران جدید'));
        $this->assertSame(1, $this->statValue($week, 'کاربران جدید'));
    }

    public function test_an_invalid_period_falls_back_to_the_default(): void
    {
        $this->actingAs($this->admin);
        $default = AnalyticsPeriod::default()->length;

        foreach ([['period' => 5], ['period' => 'abc'], ['period' => null], null, []] as $filters) {
            Livewire::test(ActivityChart::class, ['pageFilters' => $filters])
                ->assertSee("{$default} روز اخیر")
                ->assertSet('dataChecksum', Livewire::test(ActivityChart::class)->get('dataChecksum'));
        }
    }

    public function test_chart_has_shamsi_day_labels_for_every_day_of_the_period(): void
    {
        $this->actingAs($this->admin);
        $chart = Livewire::test(ActivityChart::class, ['pageFilters' => ['period' => 7]]);

        $data = (fn () => $this->getCachedData())->call($chart->instance());

        $this->assertCount(7, $data['labels']);
        $this->assertSame('09/14', end($data['labels'])); // 2026-12-05 is 14 Azar 1405
        $this->assertSame(['کاربران جدید', 'کاربران فعال'], array_column($data['datasets'], 'label'));
    }

    public function test_lesson_report_shows_cumulative_figures_and_sorts(): void
    {
        $this->actingAs($this->admin);
        $other = Lesson::where('number', 2)->sole();
        DB::table('lesson_progress')->insert([
            ['user_id' => $this->learner->id, 'lesson_id' => $this->lesson->id, 'last_opened_at' => now(), 'completed_at' => now(), 'created_at' => now(), 'updated_at' => now()],
            ['user_id' => $this->learner->id, 'lesson_id' => $other->id, 'last_opened_at' => now(), 'completed_at' => null, 'created_at' => now(), 'updated_at' => now()],
        ]);

        Livewire::test(LessonReport::class)
            ->assertSee('از ابتدا')
            ->assertSee('1-1 — سلام')
            ->assertSee('100%')
            ->assertSee('0%')
            ->assertCanSeeTableRecords(Lesson::all(), inOrder: true)
            ->sortTable('completion_rate', 'desc')
            ->assertCanSeeTableRecords(Lesson::orderBy('number')->get(), inOrder: true);
    }

    public function test_lesson_report_shows_dashes_without_activity(): void
    {
        $this->actingAs($this->admin);

        $html = Livewire::test(LessonReport::class)->html();

        // Completion rate and quiz average of both lessons show the placeholder dash.
        $this->assertSame(4, substr_count($html, 'fi-ta-placeholder'));
    }

    public function test_hard_words_follow_the_period_and_have_an_empty_state(): void
    {
        $this->actingAs($this->admin);
        Livewire::test(HardWords::class)->assertSee('در این بازه هنوز کلمه‌ی سختی ثبت نشده است.');

        $this->review($this->hello, 'hard', '2026-11-10');

        Livewire::test(HardWords::class, ['pageFilters' => ['period' => 7]])
            ->assertDontSee($this->hello->arabic);
        Livewire::test(HardWords::class, ['pageFilters' => ['period' => 30]])
            ->assertSee($this->hello->arabic)
            ->assertSee('1-1 — سلام')
            ->assertSee('سخت');
    }

    public function test_saved_words_are_listed_with_their_count(): void
    {
        $this->actingAs($this->admin);
        Livewire::test(SavedWords::class)->assertSee('هنوز کلمه‌ای ذخیره نشده است.');

        DB::table('saved_items')->insert(['user_id' => $this->learner->id, 'item_id' => $this->hello->id, 'created_at' => now()]);

        Livewire::test(SavedWords::class)
            ->assertSee($this->hello->meaning)
            ->assertCanSeeTableRecords([$this->hello]);
    }

    public function test_widgets_stay_off_the_main_dashboard_and_hidden_from_natives(): void
    {
        $this->actingAs($this->admin)->get('/'.config('admin.path'))->assertDontSee('گزارش درس‌ها');

        $this->actingAs(User::factory()->panelRole(PanelRole::Native)->create());
        $this->assertFalse(LearnerStats::canView());
        $this->assertFalse(SavedWords::canView());
    }

    private function statValue($widget, string $label): int
    {
        $stats = (fn () => $this->getStats())->call($widget->instance());

        return (int) collect($stats)->first(fn ($stat) => $stat->getLabel() === $label)->getValue();
    }

    private function review(Item $item, string $grade, string $day): void
    {
        DB::table('srs_reviews')->insert([
            'user_id' => $this->learner->id, 'item_id' => $item->id, 'client_event_id' => (string) Str::uuid(),
            'grade' => $grade, 'box_before' => 1, 'box_after' => 1, 'points' => 0,
            'reviewed_at' => now(), 'day' => $day, 'created_at' => now(),
        ]);
    }
}
