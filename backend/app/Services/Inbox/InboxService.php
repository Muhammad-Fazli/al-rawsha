<?php

namespace App\Services\Inbox;

use App\Enums\InboxEntryKind;
use App\Enums\ReviewStatus;
use App\Exceptions\RuleViolation;
use App\Models\Book;
use App\Models\BookChapter;
use App\Models\InboxBatch;
use App\Models\InboxEntry;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\PhraseCategory;
use App\Models\Shelf;
use App\Models\User;
use App\Services\Content\ContentPublisher;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * The content inbox (D-48): imports entries in batches and resolves them one by one.
 *
 * Approving adds the entry to its lesson as a draft through ContentPublisher (D-44), so the admin
 * still publishes it: a new word or section is created as a draft, and a merge goes into the
 * existing word's draft. The admin may correct the values before approving. Entries are never
 * deleted; a rejected one stays as a record and is not imported again.
 */
class InboxService
{
    /** @var array<string, list<string>> values the admin may set on approval, per entry kind */
    private const APPROVABLE = [
        'item' => ['lesson_id', 'phrase_category_id', 'kind', 'arabic', 'meaning', 'examples', 'plural', 'verb_pattern'],
        'section' => ['lesson_id', 'title', 'grammar_cat', 'body'],
        'merge' => ['meaning', 'examples', 'plural', 'verb_pattern'],
        'chapter' => ['title', 'title_fa', 'paragraphs'],
    ];

    public function __construct(
        private readonly BotExportReader $botExports,
        private readonly ContentPublisher $publisher,
    ) {}

    /**
     * Adds the entries of a collector-bot export that are not in the inbox yet. Merge requests for a
     * word the site no longer has are left out and counted.
     */
    public function importBotExport(string $path, string $fileName, User $admin): InboxBatch
    {
        $checksum = hash_file('sha256', $path);
        if (InboxBatch::where('checksum', $checksum)->exists()) {
            throw new RuleViolation('این فایل قبلاً وارد شده است.');
        }

        $candidates = collect($this->botExports->read($path));

        return DB::transaction(function () use ($candidates, $checksum, $fileName, $admin) {
            $known = InboxEntry::whereIn('external_key', $candidates->pluck('externalKey'))->pluck('external_key')->flip();
            $lessons = $this->lessonIds();
            $items = Item::whereIn('public_id', $candidates->pluck('itemPublicId')->filter())->pluck('id', 'public_id');
            $counts = ['added' => 0, 'already_in_inbox' => 0, 'missing_words' => 0];

            $batch = InboxBatch::forceCreate([
                'origin' => BotExportReader::ORIGIN, 'file_name' => $fileName, 'checksum' => $checksum,
                'counts' => $counts, 'uploaded_by' => $admin->id,
            ]);

            foreach ($candidates as $candidate) {
                $itemId = $items[$candidate->itemPublicId] ?? null;
                $outcome = match (true) {
                    isset($known[$candidate->externalKey]) => 'already_in_inbox',
                    $candidate->kind === InboxEntryKind::Merge && $itemId === null => 'missing_words',
                    default => 'added',
                };
                $counts[$outcome]++;
                if ($outcome === 'added') {
                    $batch->entries()->forceCreate([
                        'external_key' => $candidate->externalKey,
                        'kind' => $candidate->kind,
                        'lesson_id' => $lessons[$candidate->lessonKey] ?? null,
                        'item_id' => $itemId,
                        'payload' => $candidate->payload,
                    ]);
                }
            }

            $batch->forceFill(['counts' => $counts])->save();

            return $batch;
        });
    }

    /**
     * The values an approval would write, for the review form: the entry's own values, or for a
     * merge the existing word (with its pending draft) plus the suggested additions.
     *
     * @return array<string, mixed>
     */
    public function approvalValues(InboxEntry $entry): array
    {
        if ($entry->kind !== InboxEntryKind::Merge) {
            $own = ['lesson_id' => $entry->lesson_id, ...$entry->payload];
            if (isset($own['phrase_category'])) {
                $own['phrase_category_id'] = PhraseCategory::where('slug', $own['phrase_category'])->value('id');
            }

            return Arr::only($own, self::APPROVABLE[$entry->kind->value]);
        }

        $current = $this->publisher->formData($this->mergeTarget($entry));
        $add = $entry->payload;

        return [
            'meaning' => $current['meaning'],
            'examples' => array_values(array_unique([...$current['examples'] ?? [], ...$add['examples'] ?? []])) ?: null,
            'plural' => $current['plural'] ?: $add['plural'],
            'verb_pattern' => $current['verb_pattern'] ?: $add['verb_pattern'],
        ];
    }

    /**
     * Writes the entry into the course as a draft. `$values` (see approvalValues) override the
     * entry's own; a word or section needs a lesson.
     *
     * @param  array<string, mixed>  $values
     * @return Item|LessonSection|BookChapter what was created or changed
     */
    public function approve(InboxEntry $entry, User $admin, array $values = []): Model
    {
        return DB::transaction(function () use ($entry, $admin, $values) {
            $entry = $this->lockPending($entry);
            $values = [...$this->approvalValues($entry), ...Arr::only($values, self::APPROVABLE[$entry->kind->value])];

            $result = match ($entry->kind) {
                InboxEntryKind::Item => $this->publisher->create(Item::class, Arr::except($values, 'lesson_id'), $admin, [
                    'lesson_id' => $this->lessonId($values),
                    // The origin's id is kept unless the site took it meanwhile; then a new one is made.
                    'public_id' => Item::where('public_id', $entry->payload['public_id'])->exists() ? null : $entry->payload['public_id'],
                ]),
                InboxEntryKind::Section => $this->publisher->create(
                    LessonSection::class,
                    ['type' => $entry->payload['type'], ...Arr::except($values, 'lesson_id')],
                    $admin,
                    ['lesson_id' => $this->lessonId($values)],
                ),
                InboxEntryKind::Chapter => $this->createChapter($entry, $values, $admin),
                InboxEntryKind::Merge => $this->publisher->save($this->mergeTarget($entry), $values, $admin),
            };

            $this->resolve($entry, ReviewStatus::Approved, $admin, null, $result);

            return $result;
        });
    }

    /** A chapter of an existing book, or of a new draft book on the shelf (a new story); both as drafts. */
    private function createChapter(InboxEntry $entry, array $values, User $admin): BookChapter
    {
        $payload = $entry->payload;
        $book = $payload['book'] === null ? null : Book::where('slug', $payload['book'])->first()
            ?? throw new RuleViolation('کتابِ این فصل دیگر وجود ندارد.');

        if ($book === null) {
            $shelf = Shelf::where('slug', $payload['shelf'])->first() ?? throw new RuleViolation('قفسه‌ی این داستان دیگر وجود ندارد.');
            $book = $this->publisher->create(Book::class, [
                'title' => $payload['book_title'],
                'title_fa' => $payload['book_title_fa'] ?? '',
                'cover' => config('admin.inbox.new_book_cover'),
                'people' => [],
            ], $admin, ['slug' => $this->bookSlug(), 'shelf_id' => $shelf->id]);
        }

        return $this->publisher->create(BookChapter::class, $values, $admin, ['book_id' => $book->id]);
    }

    private function bookSlug(): string
    {
        do {
            $slug = 'story-'.Str::lower(Str::random(8));
        } while (Book::where('slug', $slug)->exists());

        return $slug;
    }

    public function reject(InboxEntry $entry, User $admin, ?string $note = null): void
    {
        DB::transaction(fn () => $this->resolve($this->lockPending($entry), ReviewStatus::Rejected, $admin, $note));
    }

    private function resolve(InboxEntry $entry, ReviewStatus $status, User $admin, ?string $note, ?Model $result = null): void
    {
        $entry->forceFill([
            'status' => $status,
            'reviewer_id' => $admin->id,
            'review_note' => $note,
            'reviewed_at' => now(),
        ]);
        $entry->result()->associate($result);
        $entry->save();
    }

    /** Re-reads the entry under a row lock, so two admins cannot resolve it twice. */
    private function lockPending(InboxEntry $entry): InboxEntry
    {
        $fresh = InboxEntry::whereKey($entry->getKey())->lockForUpdate()->firstOrFail();
        if (! $fresh->isPending()) {
            throw new RuleViolation('این مورد قبلاً بررسی شده است.');
        }

        return $fresh;
    }

    private function mergeTarget(InboxEntry $entry): Item
    {
        return $entry->item ?? throw new RuleViolation('کلمه‌ای که باید تکمیل شود دیگر وجود ندارد.');
    }

    private function lessonId(array $values): int
    {
        $id = $values['lesson_id'] ?? throw new RuleViolation('اول درس این مورد را انتخاب کنید.');

        return Lesson::whereKey($id)->exists() ? (int) $id : throw new RuleViolation('درس انتخاب‌شده وجود ندارد.');
    }

    /** @return array<string, int> lesson id per "{level}-{lesson}" key */
    private function lessonIds(): array
    {
        return DB::table('lessons')->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->selectRaw("CONCAT(levels.number, '-', lessons.number) as k, lessons.id")->pluck('id', 'k')
            ->map(fn ($id) => (int) $id)->all();
    }
}
