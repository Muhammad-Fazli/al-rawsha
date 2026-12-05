<?php

namespace Tests\Feature\Admin;

use App\Enums\ContentStatus;
use App\Enums\InboxEntryKind;
use App\Enums\PanelRole;
use App\Enums\ReviewStatus;
use App\Filament\Resources\InboxEntries\InboxEntryResource;
use App\Filament\Resources\InboxEntries\Pages\ListInboxEntries;
use App\Filament\Resources\InboxEntries\Pages\ViewInboxEntry;
use App\Filament\Support\InboxPresenter;
use App\Models\InboxEntry;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\User;
use App\Services\Inbox\InboxService;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Features\SupportTesting\Testable;
use Livewire\Livewire;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class InboxScreensTest extends TestCase
{
    use BuildsBotExport, BuildsContentFixture, RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        Filament::setCurrentPanel('admin');
        Storage::fake('local');
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
    }

    private function imported(): void
    {
        app(InboxService::class)->importBotExport($this->zip(), 'export.zip', $this->admin);
    }

    private function entry(string $uid): InboxEntry
    {
        return InboxEntry::where('external_key', "bot_export:{$uid}")->sole();
    }

    private function lessonId(int $number): int
    {
        return Lesson::where('number', $number)->sole()->id;
    }

    private function viewEntry(InboxEntry $entry): Testable
    {
        return Livewire::test(ViewInboxEntry::class, ['record' => $entry->getRouteKey()]);
    }

    private function upload(string $path): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('export.zip', file_get_contents($path));
    }

    public function test_an_admin_sees_the_list_and_the_view_page(): void
    {
        $this->imported();
        $this->actingAs($this->admin);

        Livewire::test(ListInboxEntries::class)
            ->assertCanSeeTableRecords(InboxEntry::all())
            ->assertSee('بدون درس')
            ->assertSee('export.zip');

        $this->get(InboxEntryResource::getUrl('view', ['record' => $this->entry('U-WORD')]))
            ->assertSuccessful()
            ->assertSee('بيت')
            ->assertSee('خانه');
    }

    public function test_natives_get_403_and_no_navigation(): void
    {
        $this->imported();
        $this->actingAs(User::factory()->panelRole(PanelRole::Native)->create());

        $this->get(InboxEntryResource::getUrl())->assertForbidden();
        $this->get(InboxEntryResource::getUrl('view', ['record' => $this->entry('U-WORD')]))->assertForbidden();
        $this->assertFalse(InboxEntryResource::canAccess());
    }

    public function test_the_list_shows_pending_entries_by_default_oldest_first(): void
    {
        $this->imported();
        $rejected = $this->entry('U-LOOSE');
        app(InboxService::class)->reject($rejected, $this->admin);
        $this->actingAs($this->admin);

        Livewire::test(ListInboxEntries::class)
            ->assertCanSeeTableRecords(InboxEntry::pending()->get(), inOrder: true)
            ->assertCanNotSeeTableRecords([$rejected])
            ->filterTable('status', ReviewStatus::Rejected->value)
            ->assertCanSeeTableRecords([$rejected])
            ->resetTableFilters()
            ->filterTable('no_lesson')
            ->assertCanSeeTableRecords(InboxEntry::pending()->whereNull('lesson_id')->where('kind', '!=', InboxEntryKind::Merge)->get())
            ->assertCanNotSeeTableRecords([$this->entry('U-WORD'), $this->entry('U-MERGE')]); // a merge stays in its word's lesson
    }

    public function test_the_navigation_badge_counts_pending_entries(): void
    {
        $this->imported();
        $this->actingAs($this->admin);
        $this->assertSame('5', InboxEntryResource::getNavigationBadge());

        app(InboxService::class)->reject($this->entry('U-WORD'), $this->admin);
        $this->assertSame('4', InboxEntryResource::getNavigationBadge());
    }

    public function test_uploading_an_export_imports_it_and_reports_the_counts(): void
    {
        $this->actingAs($this->admin);
        $zip = $this->zip();

        Livewire::test(ListInboxEntries::class)
            ->callAction('importBotExport', ['file' => $this->upload($zip)])
            ->assertHasNoActionErrors()
            ->assertNotified('5 مورد اضافه شد');

        $this->assertSame(5, InboxEntry::count());
        $this->assertSame('export.zip', InboxEntry::first()->batch->file_name);
        $this->assertSame([], Storage::disk('local')->allFiles()); // the upload is not kept

        Livewire::test(ListInboxEntries::class)
            ->callAction('importBotExport', ['file' => $this->upload($zip)])
            ->assertNotified('این فایل قبلاً وارد شده است.');
        $this->assertSame(5, InboxEntry::count());
    }

    public function test_a_bad_file_is_refused_and_adds_nothing(): void
    {
        $this->actingAs($this->admin);

        Livewire::test(ListInboxEntries::class)
            ->callAction('importBotExport', ['file' => $this->upload($this->zip(tamper: true))])
            ->assertNotified('فایل items.new.json با manifest نمی‌خواند (ناقص یا دست‌کاری‌شده).');

        $this->assertSame(0, InboxEntry::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_approving_with_a_corrected_meaning_creates_a_draft_word(): void
    {
        $this->imported();
        $entry = $this->entry('U-WORD');
        $this->actingAs($this->admin);

        $this->viewEntry($entry)
            ->mountAction('approve')
            ->assertSchemaStateSet(['lesson_id' => $this->lessonId(2), 'meaning' => 'خانه', 'arabic' => 'بيت'])
            ->setActionData(['meaning' => 'منزل'])
            ->callMountedAction()
            ->assertHasNoActionErrors()
            ->assertNotified('مورد به صورت پیش‌نویس اضافه شد.')
            ->assertActionHidden('approve')
            ->assertActionHidden('reject');

        $item = Item::where('public_id', '102new')->sole();
        $this->assertSame(['منزل', ContentStatus::Draft], [$item->meaning, $item->status]);
        $this->assertTrue($entry->refresh()->result->is($item));
    }

    public function test_an_entry_without_a_lesson_needs_one_chosen(): void
    {
        $this->imported();
        $entry = $this->entry('U-LOOSE');
        $this->actingAs($this->admin);

        $this->viewEntry($entry)
            ->callAction('approve', ['lesson_id' => null])
            ->assertHasActionErrors(['lesson_id' => 'required']);
        $this->assertTrue($entry->refresh()->isPending());

        $this->viewEntry($entry)
            ->callAction('approve', ['lesson_id' => $this->lessonId(1)])
            ->assertHasNoActionErrors();
        $this->assertSame($this->lessonId(1), Item::where('arabic', 'يلا')->sole()->lesson_id);
    }

    public function test_a_merge_view_compares_the_existing_word_with_the_bots_additions(): void
    {
        $this->imported();
        $this->actingAs($this->admin);

        $this->viewEntry($this->entry('U-MERGE'))
            ->assertSee('مرحبا')
            ->assertSee('سلام')
            ->assertSee('درود')
            ->assertSee('مرحبا كيفك')
            ->assertSee('کلمه‌ی هدف')
            ->mountAction('approve')
            ->assertSchemaStateSet(['meaning' => 'سلام']);
    }

    public function test_a_similar_word_is_shown_beside_a_new_word(): void
    {
        $this->imported();
        $this->actingAs($this->admin);

        $this->viewEntry($this->entry('U-WORD'))->assertSee('کلمه‌ی مشابه در سایت')->assertSee('مرحبا');
    }

    public function test_rejecting_stores_the_note(): void
    {
        $this->imported();
        $entry = $this->entry('U-WORD');
        $this->actingAs($this->admin);

        $this->viewEntry($entry)
            ->callAction('reject', ['review_note' => 'تکراری'])
            ->assertNotified('مورد رد شد.');

        $entry->refresh();
        $this->assertSame([ReviewStatus::Rejected, 'تکراری', $this->admin->id], [$entry->status, $entry->review_note, $entry->reviewer_id]);
    }

    public function test_resolved_entries_hide_the_actions_and_link_to_their_result(): void
    {
        $this->imported();
        $entry = $this->entry('U-WORD');
        $item = app(InboxService::class)->approve($entry, $this->admin);
        $this->actingAs($this->admin);

        $this->viewEntry($entry->refresh())
            ->assertActionHidden('approve')
            ->assertActionHidden('reject')
            ->assertSee(InboxPresenter::resultUrl($item), false);

        Livewire::test(ListInboxEntries::class)
            ->filterTable('status', ReviewStatus::Approved->value)
            ->assertTableActionHidden('approve', $entry)
            ->assertTableActionHidden('reject', $entry);
    }

    public function test_pending_entries_offer_the_actions_in_the_list(): void
    {
        $this->imported();
        $this->actingAs($this->admin);

        Livewire::test(ListInboxEntries::class)
            ->assertTableActionVisible('approve', $this->entry('U-WORD'))
            ->assertTableActionVisible('reject', $this->entry('U-WORD'));
    }
}
