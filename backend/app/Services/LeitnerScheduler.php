<?php

namespace App\Services;

use App\Enums\ReviewGrade;
use Carbon\CarbonImmutable;

/**
 * The app's Leitner rule, unchanged (D-22; src/lib/store.js gradeCard):
 * know ⇒ box + 1 (max 5); review ⇒ same box (min 1); hard ⇒ box 1 and back in 10 minutes.
 * Wait = intervals[box - 1] days, where 0 means 10 minutes.
 */
class LeitnerScheduler
{
    /** @return array{0: int, 1: CarbonImmutable} [new box, due time] */
    public function schedule(int $box, ReviewGrade $grade, CarbonImmutable $at): array
    {
        $box = match ($grade) {
            ReviewGrade::Know => min((int) config('learning.boxes'), $box + 1),
            ReviewGrade::Review => max(1, $box),
            ReviewGrade::Hard => 1,
        };
        $days = config('learning.intervals')[$box - 1];
        $due = $grade === ReviewGrade::Hard || $days === 0 ? $at->addMinutes((int) config('learning.retry_minutes')) : $at->addDays($days);

        return [$box, $due];
    }
}
