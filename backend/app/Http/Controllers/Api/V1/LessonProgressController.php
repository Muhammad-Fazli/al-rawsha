<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Http\Requests\Me\OpenLessonRequest;
use App\Models\Lesson;
use App\Services\LessonProgressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;

/** Lesson progress (API.md §3.6): where the learner is, and which lessons are done. Idempotent by nature. */
class LessonProgressController extends Controller
{
    public function __construct(private LessonProgressService $progress) {}

    public function open(OpenLessonRequest $request, Lesson $lesson): Response
    {
        $this->progress->open($request->user(), $lesson, $request->validated('section'));

        return response()->noContent();
    }

    /** Finishing a lesson pays 10 points, once per lesson. Repeats answer 0. */
    public function complete(Request $request, Lesson $lesson): JsonResponse
    {
        Gate::forUser($request->user())->authorize('useStep', [$lesson, LessonStep::Lesson]);

        return response()->json(['data' => ['points' => $this->progress->complete($request->user(), $lesson)]]);
    }

    public function uncomplete(Request $request, Lesson $lesson): Response
    {
        Gate::forUser($request->user())->authorize('useStep', [$lesson, LessonStep::Lesson]);
        $this->progress->uncomplete($request->user(), $lesson);

        return response()->noContent();
    }
}
