<?php

namespace Tests\Feature\Admin;

use App\Enums\ContentStatus;
use App\Enums\InboxEntryKind;
use App\Enums\PanelRole;
use App\Enums\ReviewStatus;
use App\Exceptions\RuleViolation;
use App\Models\InboxEntry;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\PhraseCategory;
use App\Models\Shelf;
use App\Models\User;
use App\Services\Content\ContentPublisher;
use App\Services\Inbox\InboxService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class InboxTest extends TestCase
{
    use BuildsBotExport, BuildsContentFixture, RefreshDatabase;

    private InboxService $inbox;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        $this->inbox = app(InboxService::class);
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
    }

    public function test_an_export_becomes_inbox_entries_linked_to_lessons_and_words(): void
    {
        $batch = $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);

        $this->assertSame(['added' => 5, 'already_in_inbox' => 0, 'missing_words' => 0], $batch->counts);
        $word = $this->entry('U-WORD');
        $this->assertSame(InboxEntryKind::Item, $word->kind);
        $this->assertSame($this->lesson('1-2')->id, $word->lesson_id);
        $this->assertSame('101abc', $word->item->public_id); // the bot kept it apart from a similar site word
        $this->assertSame(['public_id' => '102new', 'kind' => 'word', 'arabic' => 'بيت', 'meaning' => 'خانه',
            'examples' => ['بيتي كبير'], 'plural' => 'بيوت', 'verb_pattern' => null], $word->payload);

        $dialogue = $this->entry('U-DIALOGUE');
        $this->assertSame(['lines' => [['ar' => 'سامي: كيفك؟', 'fa' => 'خوبی؟']]], $dialogue->payload['body']);

        $merge = $this->entry('U-MERGE');
        $this->assertSame('101abc', $merge->item->public_id);
        $this->assertSame(['مرحبا كيفك'], $merge->payload['examples']);

        $this->assertNull($this->entry('U-LOOSE')->lesson_id);
        $this->assertSame('<p>هيك</p><p>این‌طوری</p>', $this->entry('U-LOOSE-G')->payload['body']['html']);
    }

    public function test_the_same_file_or_entry_is_not_imported_twice(): void
    {
        $export = $this->zip();
        $this->inbox->importBotExport($export, 'export.zip', $this->admin);

        $this->assertRefused('این فایل قبلاً وارد شده است.', fn () => $this->inbox->importBotExport($export, 'again.zip', $this->admin));

        $batch = $this->inbox->importBotExport($this->zip(note: 'دوباره'), 'later.zip', $this->admin);
        $this->assertSame(['added' => 0, 'already_in_inbox' => 5, 'missing_words' => 0], $batch->counts);
        $this->assertSame(5, InboxEntry::count());
    }

    public function test_tampered_or_foreign_files_are_refused_whole(): void
    {
        $this->assertRefused('فایل items.new.json با manifest نمی‌خواند (ناقص یا دست‌کاری‌شده).',
            fn () => $this->inbox->importBotExport($this->zip(tamper: true), 'x.zip', $this->admin));
        $this->assertRefused('نسخه‌ی فایل خروجی ربات پشتیبانی نمی‌شود.',
            fn () => $this->inbox->importBotExport($this->zip(schema: 9), 'x.zip', $this->admin));
        $this->assertRefused('ساختار فایل خروجی ربات درست نیست.',
            fn () => $this->inbox->importBotExport($this->zip(items: [['id' => 'broken']]), 'x.zip', $this->admin));

        $notZip = tempnam(sys_get_temp_dir(), 'inbox');
        file_put_contents($notZip, 'not a zip');
        $this->botExports[] = $notZip;
        $this->assertRefused('فایل ZIP معتبر نیست.', fn () => $this->inbox->importBotExport($notZip, 'x.zip', $this->admin));

        $this->assertSame(0, InboxEntry::count());
    }

    public function test_approving_a_word_adds_it_to_its_lesson_as_a_draft(): void
    {
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        $entry = $this->entry('U-WORD');

        $item = $this->inbox->approve($entry, $this->admin, ['meaning' => 'منزل', 'public_id' => 'ignored']);

        $this->assertSame(['102new', 'منزل', ContentStatus::Draft], [$item->public_id, $item->meaning, $item->status]);
        $this->assertSame($this->lesson('1-2')->id, $item->lesson_id);
        $entry->refresh();
        $this->assertSame(ReviewStatus::Approved, $entry->status);
        $this->assertTrue($entry->result->is($item));
        $this->assertRefused('این مورد قبلاً بررسی شده است.', fn () => $this->inbox->approve($entry, $this->admin));
    }

    public function test_a_taken_public_id_gets_a_new_one(): void
    {
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        Item::forceCreate(['public_id' => '102new', 'lesson_id' => $this->lesson('1-1')->id, 'kind' => 'word', 'arabic' => 'x', 'meaning' => 'y']);

        $item = $this->inbox->approve($this->entry('U-WORD'), $this->admin);

        $this->assertNotSame('102new', $item->public_id);
    }

    public function test_entries_without_a_lesson_need_one_on_approval(): void
    {
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        $loose = $this->entry('U-LOOSE');

        $this->assertRefused('اول درس این مورد را انتخاب کنید.', fn () => $this->inbox->approve($loose, $this->admin));

        $item = $this->inbox->approve($loose, $this->admin, ['lesson_id' => $this->lesson('1-1')->id]);
        $this->assertSame($this->lesson('1-1')->id, $item->lesson_id);
        $this->assertNotEmpty($item->public_id); // made by the site, as the bot assigned none
    }

    public function test_approving_a_section_appends_it_to_the_lesson_as_a_draft(): void
    {
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        $before = LessonSection::where('lesson_id', $this->lesson('1-2')->id)->max('position');

        $section = $this->inbox->approve($this->entry('U-DIALOGUE'), $this->admin);

        $this->assertSame(['dialogue', 'گفتگوی تازه', $before + 1, ContentStatus::Draft],
            [$section->type, $section->title, $section->position, $section->status]);
    }

    public function test_a_merge_adds_to_the_existing_words_draft_only(): void
    {
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        $merge = $this->entry('U-MERGE');
        $word = Item::where('public_id', '101abc')->sole();
        app(ContentPublisher::class)->publish($word, $this->admin);

        $values = $this->inbox->approvalValues($merge);
        $this->assertSame(['مرحبا يا صديقي', 'مرحبا كيفك'], $values['examples']);
        $this->assertSame('مراحب', $values['plural']); // the word's own plural wins
        $this->assertSame('سلام', $values['meaning']);
        $this->assertSame('درود', $merge->payload['meaning_alternative']);

        $this->inbox->approve($merge, $this->admin);

        $word->refresh();
        $this->assertSame(['مرحبا يا صديقي'], $word->examples); // the live word is unchanged
        $this->assertSame(['مرحبا يا صديقي', 'مرحبا كيفك'], $word->draft->payload['examples']);
    }

    public function test_rejecting_keeps_the_entry_as_a_record(): void
    {
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        $entry = $this->entry('U-WORD');

        $this->inbox->reject($entry, $this->admin, 'تکراری');

        $entry->refresh();
        $this->assertSame([ReviewStatus::Rejected, 'تکراری', $this->admin->id], [$entry->status, $entry->review_note, $entry->reviewer_id]);
        $this->assertFalse(Item::where('public_id', '102new')->exists());
    }

    public function test_only_admins_use_the_inbox(): void
    {
        $native = User::factory()->panelRole(PanelRole::Native)->create();
        $this->inbox->importBotExport($this->zip(), 'export.zip', $this->admin);
        $entry = $this->entry('U-WORD');

        $this->assertTrue($this->admin->can('import', InboxEntry::class));
        $this->assertTrue($this->admin->can('review', $entry));
        $this->assertFalse($native->can('viewAny', InboxEntry::class));
        $this->assertFalse($native->can('review', $entry));

        $this->inbox->reject($entry, $this->admin);
        $this->assertFalse($this->admin->can('review', $entry->refresh()));
        $this->assertFalse($this->admin->can('delete', $entry));
    }

    public function test_v2_exports_bring_chapters_and_phrase_groups(): void
    {
        $items = [['id' => '103new', 'a' => 'يلا', 'm' => 'بزن بریم', 's' => 'idiom', 'l' => 1, 'h' => 2, 'pc' => 'greet']];
        $batch = $this->inbox->importBotExport($this->zip(items: $items, schema: 2), 'v2.zip', $this->admin);

        $this->assertSame(7, $batch->counts['added']);
        $story = $this->entry('U-STORY');
        $this->assertSame(InboxEntryKind::Chapter, $story->kind);
        $this->assertNull($story->payload['book']);
        $this->assertSame('b1', $this->entry('U-CHAPTER')->payload['book']);
        $this->assertSame('greet', $this->entry('item-103new')->payload['phrase_category']);
    }

    public function test_v1_exports_still_import_without_chapters(): void
    {
        $batch = $this->inbox->importBotExport($this->zip(schema: 1), 'v1.zip', $this->admin);

        $this->assertSame(5, $batch->counts['added']);
        $this->assertSame(0, InboxEntry::where('kind', InboxEntryKind::Chapter->value)->count());
    }

    public function test_approving_a_new_story_creates_a_draft_book_and_chapter(): void
    {
        $this->inbox->importBotExport($this->zip(schema: 2), 'v2.zip', $this->admin);

        $chapter = $this->inbox->approve($this->entry('U-STORY'), $this->admin, ['title_fa' => 'فصل یکم']);

        $book = $chapter->book;
        $this->assertSame(ContentStatus::Draft, $book->status);
        $this->assertSame('قصة جديدة', $book->title);
        $this->assertSame(Shelf::where('slug', 'books')->value('id'), $book->shelf_id);
        $this->assertSame([], $book->people);
        $this->assertSame(config('admin.inbox.new_book_cover'), $book->cover);
        $this->assertSame(ContentStatus::Draft, $chapter->status);
        $this->assertSame(1, $chapter->number);
        $this->assertSame('فصل یکم', $chapter->title_fa);
        $this->assertSame('في بيت صغير', $chapter->paragraphs[1]['ar']);
        $this->assertSame(ReviewStatus::Approved, $this->entry('U-STORY')->status);

        $existing = $this->inbox->approve($this->entry('U-CHAPTER'), $this->admin);
        $this->assertSame('b1', $existing->book->slug);
        $this->assertSame(3, $existing->number); // b1 has chapters 1 and 2
    }

    public function test_the_phrase_group_maps_to_its_id_on_approval(): void
    {
        $items = [['id' => '103new', 'a' => 'يلا', 'm' => 'بزن بریم', 's' => 'idiom', 'l' => 1, 'h' => 2, 'pc' => 'greet']];
        $this->inbox->importBotExport($this->zip(items: $items, schema: 2), 'v2.zip', $this->admin);

        $item = $this->inbox->approve($this->entry('item-103new'), $this->admin);
        $this->assertSame('greet', $item->phraseCategory->slug);

        $other = PhraseCategory::where('slug', 'other')->value('id');
        $second = [['id' => '104new', 'a' => 'شو', 'm' => 'چه', 's' => 'idiom', 'l' => 1, 'h' => 2, 'pc' => 'greet']];
        $this->inbox->importBotExport($this->zip(items: $second, schema: 2, note: 'b'), 'v2b.zip', $this->admin);
        $changed = $this->inbox->approve($this->entry('item-104new'), $this->admin, ['phrase_category_id' => $other]);
        $this->assertSame($other, $changed->phrase_category_id);
    }

    public function test_unknown_shelves_books_and_phrase_groups_refuse_the_file(): void
    {
        $chapter = fn (array $over) => [['uid' => 'X', 'shelf' => 'books', 'book' => null, 'book_title' => 'ك', 'book_title_fa' => 'ک', 'title' => 'ع', 'title_fa' => '', 'paragraphs' => [['ar' => 'ا', 'fa' => 'ب']], ...$over]];
        $badItem = [['id' => '105', 'a' => 'ا', 'm' => 'ب', 's' => 'idiom', 'l' => 1, 'h' => 2, 'pc' => 'nope']];

        $this->assertRefused('قفسه‌ی «nope» وجود ندارد.', fn () => $this->inbox->importBotExport($this->zip(schema: 2, chapters: $chapter(['shelf' => 'nope'])), 'x.zip', $this->admin));
        $this->assertRefused('کتاب «nope» وجود ندارد.', fn () => $this->inbox->importBotExport($this->zip(schema: 2, chapters: $chapter(['book' => 'nope'])), 'y.zip', $this->admin));
        $this->assertRefused('گروه عبارت «nope» وجود ندارد.', fn () => $this->inbox->importBotExport($this->zip(items: $badItem, schema: 2), 'z.zip', $this->admin));
        $this->assertSame(0, InboxEntry::count());
    }

    private function entry(string $uid): InboxEntry
    {
        return InboxEntry::where('external_key', "bot_export:{$uid}")->sole();
    }

    private function lesson(string $key): Lesson
    {
        [$level, $number] = explode('-', $key);

        return Lesson::where('number', $number)->whereHas('level', fn ($q) => $q->where('number', $level))->sole();
    }

    private function assertRefused(string $message, callable $call): void
    {
        try {
            $call();
            $this->fail('Expected a RuleViolation.');
        } catch (RuleViolation $e) {
            $this->assertSame($message, $e->getMessage());
        }
    }
}
