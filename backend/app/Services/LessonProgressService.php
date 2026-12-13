<?php

namespace App\Services;

use App\Enums\ScoreReason;
use App\Models\Lesson;
use App\Models\LessonProgress;
use App\Models\User;

/** Where the learner is in a lesson and which lessons are done (API.md §3.6). Every call is idempotent. */
class LessonProgressService
{
    public function __construct(private ScoreService $score, private ActivityService $activity) {}

    /** Remember the section the learner opened last, and count today as active. */
    public function open(User $user, Lesson $lesson, int $section): void
    {
        $now = now();

        LessonProgress::query()->toBase()->upsert([[
            'user_id' => $user->id, 'lesson_id' => $lesson->id, 'last_section' => $section,
            'last_opened_at' => $now, 'created_at' => $now, 'updated_at' => $now,
        ]], ['user_id', 'lesson_id'], ['last_section', 'last_opened_at', 'updated_at']);
        $this->activity->markActive($user->id);
    }

    /** Finishing a lesson pays its points once per lesson (the score once_key). Returns the points added: 0 on a repeat. */
    public function complete(User $user, Lesson $lesson): int
    {
        $now = now();
        $where = ['user_id' => $user->id, 'lesson_id' => $lesson->id];

        // The first completion time stays; a repeat changes nothing.
        LessonProgress::insertOrIgnore([...$where, 'completed_at' => $now, 'created_at' => $now, 'updated_at' => $now]);
        LessonProgress::where($where)->whereNull('completed_at')->update(['completed_at' => $now, 'updated_at' => $now]);
        $points = $this->score->award($user, ScoreReason::Lesson, $lesson->key());
        $this->activity->markActive($user->id);

        return $points;
    }

    /** Un-finishing keeps the points already earned (D-11, rule unchanged). */
    public function uncomplete(User $user, Lesson $lesson): void
    {
        LessonProgress::where(['user_id' => $user->id, 'lesson_id' => $lesson->id])
            ->update(['completed_at' => null, 'updated_at' => now()]);
    }
}
