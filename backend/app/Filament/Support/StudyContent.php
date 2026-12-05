<?php

namespace App\Filament\Support;

use App\Enums\ContentStatus;
use App\Models\Lesson;
use App\Models\Level;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Collection;

/**
 * The course as natives study it: live values in learner order, hidden rows left out.
 * Drafts stay in, so a reviewer can also check words that are not published yet.
 */
final class StudyContent
{
    /** @return Collection<int, Level> levels with their lessons, each lesson with its level loaded */
    public static function levels(): Collection
    {
        return Level::query()
            ->tap(self::visible(...))
            ->orderBy('number')
            ->with(['lessons' => self::visible(...), 'lessons.level'])
            ->get();
    }

    /** The lesson with its sections and words, both in learner order. */
    public static function lesson(int $id): Lesson
    {
        return Lesson::query()
            ->tap(self::visible(...))
            ->with([
                'level',
                'sections' => self::visible(...),
                'items' => fn (Relation $items) => self::visible($items)->orderBy('position'),
            ])
            ->findOrFail($id);
    }

    /** @return array<int, string> lesson id => "1-2 — title", for choosing the lesson a word belongs to */
    public static function lessonOptions(): array
    {
        return Lesson::query()
            ->tap(self::visible(...))
            ->with('level')
            ->get()
            ->sortBy(fn (Lesson $lesson) => [$lesson->level->number, $lesson->position])
            ->mapWithKeys(fn (Lesson $lesson) => [$lesson->id => ContentLabels::lesson($lesson)])
            ->all();
    }

    private static function visible(Builder|Relation $query): Builder|Relation
    {
        return $query->whereNot('status', ContentStatus::Hidden->value);
    }
}
