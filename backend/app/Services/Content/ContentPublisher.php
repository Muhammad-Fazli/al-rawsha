<?php

namespace App\Services\Content;

use App\Enums\ContentStatus;
use App\Enums\RevisionAction;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * The single place where panel edits reach course content (D-43, D-44).
 *
 * - Rows that learners cannot see (draft, hidden) change directly.
 * - Edits to a published row wait in its ContentDraft and go live on publish.
 * - Nothing is deleted: "hide" takes a row out of the app and keeps learners' data.
 * - Every change is written to content_revisions with its author.
 *
 * Models passed here must use App\Models\Concerns\Publishable.
 */
class ContentPublisher
{
    public function __construct(private readonly CardImageStore $files) {}

    /**
     * Creates a row as a draft.
     *
     * @param  class-string<Model>  $class
     * @param  array<string, mixed>  $parent  keys of the row it belongs to, e.g. ['lesson_id' => 5]
     */
    public function create(string $class, array $data, ?User $user, array $parent = []): Model
    {
        return DB::transaction(function () use ($class, $data, $user, $parent) {
            $record = new $class;
            $record->fill($this->editable($record, $data));
            $record->forceFill($parent);
            $record->status = ContentStatus::Draft;
            $record->save();
            $this->log($record, RevisionAction::Created, $this->snapshot($record), $user);

            return $record;
        });
    }

    /** Form data for editing: the live row with any pending draft laid over it. */
    public function formData(Model $record): array
    {
        $live = Arr::only($record->attributesToArray(), $record->editableAttributes());

        return array_merge($live, $record->draft?->payload ?? []);
    }

    /** Saves a panel edit: straight to the row while unpublished, otherwise into its draft. */
    public function save(Model $record, array $data, ?User $user): Model
    {
        $data = $this->editable($record, $data);

        return DB::transaction(function () use ($record, $data, $user) {
            if (! $record->isPublished()) {
                $before = $record->getAttributes();
                $changes = $this->apply($record, $data);
                $this->releaseFiles($record, $before, keep: $record->getAttributes());
                if ($changes) {
                    $this->log($record, RevisionAction::Updated, $changes, $user);
                }

                return $record;
            }

            $changes = $this->diff($record, $data);
            $previous = $record->draft;
            if (! $changes) {
                $previous?->delete();
                $this->releaseFiles($record, $previous?->payload ?? [], keep: $record->getAttributes());

                return $record;
            }

            $payload = Arr::only($data, array_keys($changes));
            $this->releaseFiles($record, $previous?->payload ?? [], keep: $payload + $record->getAttributes());
            $record->draft()->updateOrCreate([], ['payload' => $payload, 'user_id' => $user?->id]);
            $this->log($record, RevisionAction::DraftSaved, $changes, $user);

            return $record->unsetRelation('draft');
        });
    }

    /** Makes the row (and its pending draft, if any) live. */
    public function publish(Model $record, ?User $user): void
    {
        DB::transaction(function () use ($record, $user) {
            $draft = $record->draft;
            $replaced = $record->getAttributes();
            $changes = $draft ? $this->apply($record, $draft->payload) : [];
            $draft?->delete();
            $this->releaseFiles($record, $replaced, keep: $record->getAttributes());

            if (! $record->isPublished()) {
                $changes['status'] = [$record->status->value, ContentStatus::Published->value];
                $record->status = ContentStatus::Published;
                $record->save();
            }
            if ($changes) {
                $this->log($record->unsetRelation('draft'), RevisionAction::Published, $changes, $user);
            }
        });
    }

    public function discardDraft(Model $record, ?User $user): void
    {
        DB::transaction(function () use ($record, $user) {
            $draft = $record->draft ?? throw new InvalidArgumentException('This row has no draft.');
            $draft->delete();
            $this->releaseFiles($record, $draft->payload, keep: $record->getAttributes());
            $this->log($record->unsetRelation('draft'), RevisionAction::DraftDiscarded, $draft->payload, $user);
        });
    }

    /** Takes the row out of the app (instead of deleting it). A pending draft stays. */
    public function hide(Model $record, ?User $user): void
    {
        $this->changeStatus($record, ContentStatus::Hidden, RevisionAction::Hidden, $user);
    }

    /** Puts a hidden row back in the app. */
    public function restore(Model $record, ?User $user): void
    {
        if ($record->status !== ContentStatus::Hidden) {
            throw new InvalidArgumentException('Only hidden rows can be restored.');
        }
        $this->changeStatus($record, ContentStatus::Published, RevisionAction::Restored, $user);
    }

    /**
     * "Publish every change in this lesson": the lesson itself, then its sections and items that are
     * drafts or have a pending draft. Hidden rows stay hidden. Returns how many rows were published.
     */
    public function publishLesson(Lesson $lesson, ?User $user): int
    {
        return DB::transaction(function () use ($lesson, $user) {
            $rows = collect([$lesson])
                ->concat($lesson->sections()->with('draft')->get())
                ->concat($lesson->items()->with('draft')->get())
                ->filter(fn (Model $row) => $row->status === ContentStatus::Draft
                    || ($row->isPublished() && $row->draft !== null));

            $rows->each(fn (Model $row) => $this->publish($row, $user));

            return $rows->count();
        });
    }

    public function hasPendingChanges(Model $record): bool
    {
        return $record->status === ContentStatus::Draft || $record->draft()->exists();
    }

    private function changeStatus(Model $record, ContentStatus $to, RevisionAction $action, ?User $user): void
    {
        DB::transaction(function () use ($record, $to, $action, $user) {
            $from = $record->status;
            $record->status = $to;
            $record->save();
            $this->log($record, $action, ['status' => [$from->value, $to->value]], $user);
        });
    }

    /** @return array<string, array{0: mixed, 1: mixed}> changed attributes as [old, new] */
    private function apply(Model $record, array $data): array
    {
        $changes = $this->diff($record, $data);
        $record->fill(Arr::only($data, array_keys($changes)));
        $record->save();

        return $changes;
    }

    /** @return array<string, array{0: mixed, 1: mixed}> */
    private function diff(Model $record, array $data): array
    {
        $probe = (clone $record)->fill($data);
        $changes = [];
        foreach (array_keys($probe->getDirty()) as $key) {
            $changes[$key] = [$record->getAttributeValue($key), $probe->getAttributeValue($key)];
        }

        return $changes;
    }

    private function editable(Model $record, array $data): array
    {
        return Arr::only($data, $record->editableAttributes());
    }

    /** Deletes uploaded files that `$old` pointed to and `$keep` no longer does. */
    private function releaseFiles(Model $record, array $old, array $keep): void
    {
        foreach ($record->fileAttributes() as $key) {
            if (! empty($old[$key]) && ($keep[$key] ?? null) !== $old[$key]) {
                $this->files->delete($old[$key]);
            }
        }
    }

    private function snapshot(Model $record): array
    {
        return array_map(fn ($value) => [null, $value], Arr::only($record->attributesToArray(), $record->editableAttributes()));
    }

    private function log(Model $record, RevisionAction $action, array $changes, ?User $user): void
    {
        $record->revisions()->create(['action' => $action, 'changes' => $changes ?: null, 'user_id' => $user?->id]);
    }
}
