<?php

namespace App\Services\Content;

use App\Enums\RevisionAction;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

/**
 * Applies a drag-and-drop order (D-44): lessons of a level, sections or items of a lesson.
 * Order changes go live at once (they are not drafts) and are recorded in the parent's history.
 */
class ContentReorderer
{
    /** Offset used to step out of (lesson_id, position) uniqueness while renumbering. */
    private const TEMP_OFFSET = 10000;

    private const COLUMN = 'position';

    /**
     * @param  string  $relation  a HasMany of $parent ordered by `position`, e.g. "sections"
     * @param  list<int|string>  $orderedIds  every child id, in the new order
     */
    public function reorder(Model $parent, string $relation, array $orderedIds, ?User $user): void
    {
        $orderedIds = array_values(array_map('intval', $orderedIds));

        DB::transaction(function () use ($parent, $relation, $orderedIds, $user) {
            $children = fn () => $parent->{$relation}()->reorder();
            $before = $children()->lockForUpdate()->orderBy(self::COLUMN)->pluck('id')->all();

            $sorted = $orderedIds;
            sort($sorted);
            $expected = $before;
            sort($expected);
            if ($sorted !== $expected) {
                throw new InvalidArgumentException("The new order must list every {$relation} row exactly once.");
            }
            if ($before === $orderedIds) {
                return;
            }

            $children()->increment(self::COLUMN, self::TEMP_OFFSET);
            foreach ($orderedIds as $index => $id) {
                $children()->whereKey($id)->update([self::COLUMN => $index + 1]);
            }

            $parent->revisions()->create([
                'action' => RevisionAction::Reordered,
                'changes' => [$relation => [$before, $orderedIds]],
                'user_id' => $user?->id,
            ]);
        });
    }
}
