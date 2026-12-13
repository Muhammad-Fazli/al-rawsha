<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Http\Requests\Me\QuizRequest;
use App\Models\Lesson;
use App\Services\QuizService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

/** The lesson quiz (API.md §3.7, gate «quiz»). The server grades; the client sends choices only. */
class QuizController extends Controller
{
    public function __construct(private QuizService $quiz) {}

    public function store(QuizRequest $request): JsonResponse
    {
        $data = $request->validated();
        $lesson = Lesson::fromKeyOrFail($data['lesson']);
        Gate::forUser($request->user())->authorize('useStep', [$lesson, LessonStep::Quiz]);

        return response()->json(['data' => $this->quiz->grade($request->user(), $lesson, $data['client_event_id'], $data['answers'])]);
    }
}
