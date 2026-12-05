<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\User;
use App\Services\Analytics\AnalyticsPeriod;
use App\Services\Analytics\LearnerAnalytics;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class LearnerAnalyticsTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private LearnerAnalytics $analytics;

    private User $learner;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        // 22:00 UTC is already the next day in Tehran (+03:30).
        $this->travelTo(CarbonImmutable::parse('2026-12-05 22:00:00', 'UTC'));
        $this->analytics = app(LearnerAnalytics::class);
        $this->learner = User::factory()->create();
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
    }

    public function test_the_period_is_made_of_tehran_days(): void
    {
        $period = AnalyticsPeriod::lastDays(7);

        $this->assertSame('2026-12-06', $period->lastDay);
        $this->assertSame('2026-11-30', $period->firstDay);
        $this->assertCount(7, $period->days());
        $this->assertSame('2026-11-29 20:30:00', $period->start->toDateTimeString());
        $this->assertSame(config('admin.analytics.default_period'), AnalyticsPeriod::default()->length);

        $this->expectException(InvalidArgumentException::class);
        AnalyticsPeriod::lastDays(5);
    }

    public function test_summary_counts_learners_only(): void
    {
        $this->active($this->learner, '2026-12-06');
        $this->active($this->admin, '2026-12-06');
        $old = User::factory()->create(['created_at' => now()->subDays(40)]);
        $this->active($old, '2026-11-20');

        $summary = $this->analytics->summary(AnalyticsPeriod::lastDays(30));

        $this->assertSame(1, $summary['new_learners']);
        $this->assertSame([1 => 1, 7 => 1, 30 => 2], $summary['active']);
        $this->assertSame(0, $summary['active_subscribers']);
    }

    public function test_daily_fills_every_day_and_buckets_signups_by_tehran_day(): void
    {
        $this->active($this->learner, '2026-12-06');
        User::factory()->create(['created_at' => '2026-12-04 21:00:00']); // 00:30 on the 5th in Tehran

        $daily = $this->analytics->daily(AnalyticsPeriod::lastDays(7));

        $this->assertCount(7, $daily);
        $this->assertSame(['new_learners' => 1, 'active' => 1], $daily['2026-12-06']);
        $this->assertSame(['new_learners' => 1, 'active' => 0], $daily['2026-12-05']);
        $this->assertSame(['new_learners' => 0, 'active' => 0], $daily['2026-11-30']);
    }

    public function test_lessons_carry_cumulative_progress_and_quiz_average(): void
    {
        $this->importFixture();
        $lesson = Lesson::where('number', 1)->sole();
        $other = User::factory()->create();
        $this->progress($this->learner, $lesson, completed: true);
        $this->progress($other, $lesson, completed: false);
        $this->progress($this->admin, $lesson, completed: true);
        $this->quiz($this->learner, $lesson, 80, []);
        $this->quiz($other, $lesson, 61, []);

        $row = $this->analytics->lessons()->firstWhere('id', $lesson->id);

        $this->assertSame([2, 1, 2, 71], [(int) $row->opened, (int) $row->completed, (int) $row->quizzes, (int) $row->quiz_average]);
        $this->assertCount(2, $this->analytics->lessons());
    }

    public function test_hard_words_add_hard_grades_and_quiz_mistakes_within_the_period(): void
    {
        $this->importFixture();
        $lesson = Lesson::where('number', 1)->sole();
        [$hello, $howAreYou] = [Item::where('public_id', '101abc')->sole(), Item::where('public_id', '101abcx')->sole()];
        $this->review($this->learner, $hello, 'hard', '2026-12-06');
        $this->review($this->learner, $hello, 'know', '2026-12-06');
        $this->review($this->learner, $howAreYou, 'hard', '2026-10-01'); // outside the period
        $this->quiz($this->learner, $lesson, 50, ['101abc', '101abcx']);
        $this->quiz($this->admin, $lesson, 0, ['101abcx']);

        $words = $this->analytics->hardWords(AnalyticsPeriod::lastDays(7));

        $this->assertSame(['101abc', '101abcx'], $words->pluck('public_id')->all());
        $this->assertSame([1, 1, 2], [$words[0]->hard_grades, $words[0]->quiz_mistakes, $words[0]->struggles]);
        $this->assertSame([0, 1], [$words[1]->hard_grades, $words[1]->quiz_mistakes]);
    }

    public function test_most_saved_words_rank_by_learners(): void
    {
        $this->importFixture();
        [$hello, $went] = [Item::where('public_id', '101abc')->sole(), Item::where('public_id', '102xyz')->sole()];
        $other = User::factory()->create();
        DB::table('saved_items')->insert([
            ['user_id' => $this->learner->id, 'item_id' => $went->id, 'created_at' => now()],
            ['user_id' => $other->id, 'item_id' => $went->id, 'created_at' => now()],
            ['user_id' => $other->id, 'item_id' => $hello->id, 'created_at' => now()],
            ['user_id' => $this->admin->id, 'item_id' => $hello->id, 'created_at' => now()],
        ]);

        $words = $this->analytics->mostSavedWords();

        $this->assertSame(['102xyz', '101abc'], $words->pluck('public_id')->all());
        $this->assertSame([2, 1], $words->pluck('saved_by')->map(fn ($n) => (int) $n)->all());
    }

    private function active(User $user, string $day): void
    {
        DB::table('activity_days')->insert(['user_id' => $user->id, 'day' => $day, 'reviews' => 1]);
    }

    private function progress(User $user, Lesson $lesson, bool $completed): void
    {
        DB::table('lesson_progress')->insert([
            'user_id' => $user->id, 'lesson_id' => $lesson->id, 'last_opened_at' => now(),
            'completed_at' => $completed ? now() : null, 'created_at' => now(), 'updated_at' => now(),
        ]);
    }

    private function quiz(User $user, Lesson $lesson, int $score, array $wrong): void
    {
        DB::table('quiz_results')->insert([
            'user_id' => $user->id, 'lesson_id' => $lesson->id, 'client_event_id' => (string) Str::uuid(),
            'score' => $score, 'correct' => null, 'total' => null, 'source' => 'app',
            'wrong_items' => json_encode($wrong), 'created_at' => now(),
        ]);
    }

    private function review(User $user, Item $item, string $grade, string $day): void
    {
        DB::table('srs_reviews')->insert([
            'user_id' => $user->id, 'item_id' => $item->id, 'client_event_id' => (string) Str::uuid(),
            'grade' => $grade, 'box_before' => 1, 'box_after' => 1, 'points' => 0,
            'reviewed_at' => now(), 'day' => $day, 'created_at' => now(),
        ]);
    }
}
