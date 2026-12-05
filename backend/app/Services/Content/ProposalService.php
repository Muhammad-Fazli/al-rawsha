<?php

namespace App\Services\Content;

use App\Enums\ProposalKind;
use App\Enums\ProposalStatus;
use App\Exceptions\ContentRuleViolation;
use App\Models\ContentProposal;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * Natives' correction proposals (D-45).
 *
 * What may be proposed: a word's text (arabic, meaning, examples, plural) and its lesson; the text
 * of a dialogue or passage section; the order of a lesson's words.
 * Approving an edit puts it into the row's draft (ContentPublisher), so an admin still publishes it.
 * Approving an order applies it at once, because order changes are live by design (D-44).
 */
class ProposalService
{
    /** @var array<class-string<Model>, list<string>> */
    private const EDITABLE = [
        Item::class => ['arabic', 'meaning', 'examples', 'plural', 'lesson_id'],
        LessonSection::class => ['body'],
    ];

    /** Section types whose text natives may correct; grammar notes are HTML and stay admin-only. */
    public const SECTION_TYPES = ['dialogue', 'passage'];

    public function __construct(
        private readonly ContentPublisher $publisher,
        private readonly ContentReorderer $reorderer,
    ) {}

    /** @return list<string> attributes a native may propose for this row */
    public function editableFields(Model $record): array
    {
        if ($record instanceof LessonSection && ! in_array($record->type, self::SECTION_TYPES, true)) {
            return [];
        }

        return self::EDITABLE[$record::class] ?? [];
    }

    /** Values the native starts from: what learners see now. */
    public function currentValues(Model $record): array
    {
        return Arr::only($record->attributesToArray(), $this->editableFields($record));
    }

    public function proposeEdit(Model $record, array $values, ?string $note, User $author): ContentProposal
    {
        $fields = $this->editableFields($record) ?: throw new ContentRuleViolation('این بخش با پیشنهاد قابل اصلاح نیست.');
        // Compared through the model's casts, so "5" and 5 or re-encoded JSON are not seen as changes.
        $probe = (clone $record)->fill(Arr::only($values, $fields));
        $changed = array_keys(Arr::only($probe->getDirty(), $fields));
        if (! $changed) {
            throw new ContentRuleViolation('تغییری انجام نشده است؛ مقدار را اصلاح کنید.');
        }

        return $this->store(
            $record,
            ProposalKind::Edit,
            Arr::only($this->currentValues($record), $changed),
            Arr::only($probe->attributesToArray(), $changed),
            $note,
            $author,
        );
    }

    /** @param list<int> $itemIds the lesson's words in the proposed order */
    public function proposeOrder(Lesson $lesson, array $itemIds, ?string $note, User $author): ContentProposal
    {
        $current = $this->wordOrder($lesson);
        $itemIds = array_values(array_map('intval', $itemIds));
        if ($itemIds === $current) {
            throw new ContentRuleViolation('تغییری انجام نشده است؛ مقدار را اصلاح کنید.');
        }
        if (array_diff($itemIds, $current) || count($itemIds) !== count(array_unique($itemIds))) {
            throw new ContentRuleViolation('ترتیب پیشنهادی شامل کلمه‌هایی است که در این درس نیستند.');
        }

        return $this->store($lesson, ProposalKind::Reorder, ['items' => $current], ['items' => $itemIds], $note, $author);
    }

    /** @return list<int> the lesson's word ids in their current order */
    public function wordOrder(Lesson $lesson): array
    {
        return $lesson->items()->reorder()->orderBy('position')->pluck('id')->all();
    }

    /**
     * True when the row changed after the native proposed, so the admin should compare before approving.
     */
    public function isOutdated(ContentProposal $proposal): bool
    {
        $record = $proposal->proposable;
        if (! $record) {
            return true;
        }

        $now = $proposal->kind === ProposalKind::Reorder
            ? ['items' => $this->wordOrder($record)]
            : Arr::only($this->currentValues($record), array_keys($proposal->original));

        return $now != $proposal->original;
    }

    public function approve(ContentProposal $proposal, User $reviewer, ?string $note = null): void
    {
        $this->resolve($proposal, ProposalStatus::Approved, $reviewer, $note, function () use ($proposal, $reviewer) {
            $record = $proposal->proposable ?? throw new ContentRuleViolation('مورد پیشنهادی دیگر وجود ندارد.');

            if ($proposal->kind === ProposalKind::Reorder) {
                $this->reorderer->reorder($record, 'items', $this->mergeOrder($proposal->proposed['items'], $this->wordOrder($record)), $reviewer);

                return;
            }

            // Laid over the current form data so an admin's own pending draft is kept.
            $this->publisher->save($record, array_merge($this->publisher->formData($record), $proposal->proposed), $reviewer);
        });
    }

    public function reject(ContentProposal $proposal, User $reviewer, ?string $note = null): void
    {
        $this->resolve($proposal, ProposalStatus::Rejected, $reviewer, $note);
    }

    private function store(Model $record, ProposalKind $kind, array $original, array $proposed, ?string $note, User $author): ContentProposal
    {
        $proposal = new ContentProposal([
            'kind' => $kind,
            'original' => $original,
            'proposed' => $proposed,
            'note' => filled($note) ? trim($note) : null,
            'user_id' => $author->id,
        ]);
        $proposal->status = ProposalStatus::Pending;
        $proposal->proposable()->associate($record);
        $proposal->save();

        return $proposal;
    }

    private function resolve(ContentProposal $proposal, ProposalStatus $status, User $reviewer, ?string $note, ?callable $apply = null): void
    {
        DB::transaction(function () use ($proposal, $status, $reviewer, $note, $apply) {
            $proposal = ContentProposal::lockForUpdate()->findOrFail($proposal->id);
            if (! $proposal->isPending()) {
                throw new ContentRuleViolation('این پیشنهاد قبلاً بررسی شده است.');
            }
            $apply && $apply();

            $proposal->status = $status;
            $proposal->reviewer_id = $reviewer->id;
            $proposal->review_note = filled($note) ? trim($note) : null;
            $proposal->reviewed_at = now();
            $proposal->save();
        });
        $proposal->refresh();
    }

    /**
     * The proposed order, adjusted to the lesson as it is now: words removed since are dropped,
     * words added since keep their place at the end.
     *
     * @return list<int>
     */
    private function mergeOrder(array $proposed, array $current): array
    {
        $kept = array_values(array_intersect($proposed, $current));

        return [...$kept, ...array_values(array_diff($current, $kept))];
    }
}
