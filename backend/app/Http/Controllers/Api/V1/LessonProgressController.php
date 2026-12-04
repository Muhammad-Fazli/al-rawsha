<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Services\ActivityService;
use App\Services\ScoreService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

/** Lesson progress (API.md §3.6): where the learner is, and which lessons are done. Idempotent by nature. */
class LessonProgressController extends Controller
{
    public function __construct(private ScoreService $score) {}

    public function open(Request $request, Lesson $lesson): Response
    {
        $user = $request->user();
        Gate::forUser($user)->authorize('useStep', [$lesson, LessonStep::Lesson]);
        $section = $request->validate(['section' => ['required', 'integer', 'min:0', 'max:999']])['section'];
        $now = now();

        DB::table('lesson_progress')->upsert([[
            'user_id' => $user->id, 'lesson_id' => $lesson->id, 'last_section' => $section,
            'last_opened_at' => $now, 'created_at' => $now, 'updated_at' => $now,
        ]], ['user_id', 'lesson_id'], ['last_section', 'last_opened_at', 'updated_at']);
        $this->markActive($user->id);

        return response()->noContent();
    }

    /** Finishing a lesson pays 10 points, once per lesson (the score once_key). Repeats answer 0. */
    public function complete(Request $request, Lesson $lesson): JsonResponse
    {
        $user = $request->user();
        Gate::forUser($user)->authorize('useStep', [$lesson, LessonStep::Lesson]);
        $now = now();
        $where = ['user_id' => $user->id, 'lesson_id' => $lesson->id];

        // The first completion time stays; a repeat changes nothing.
        DB::table('lesson_progress')->insertOrIgnore([...$where, 'completed_at' => $now, 'created_at' => $now, 'updated_at' => $now]);
        DB::table('lesson_progress')->where($where)->whereNull('completed_at')->update(['completed_at' => $now, 'updated_at' => $now]);
        $points = $this->score->award($user, 'lesson', "lesson:{$lesson->key()}");
        $this->markActive($user->id);

        return response()->json(['data' => ['points' => $points]]);
    }

    /** Un-finishing keeps the points already earned (D-11, rule unchanged). */
    public function uncomplete(Request $request, Lesson $lesson): Response
    {
        Gate::forUser($request->user())->authorize('useStep', [$lesson, LessonStep::Lesson]);
        DB::table('lesson_progress')->where(['user_id' => $request->user()->id, 'lesson_id' => $lesson->id])
            ->update(['completed_at' => null, 'updated_at' => now()]);

        return response()->noContent();
    }

    private function markActive(int $userId): void
    {
        $day = ActivityService::today();
        DB::table('activity_days')->insertOrIgnore(['user_id' => $userId, 'day' => $day, 'reviews' => 0]);
    }
}
