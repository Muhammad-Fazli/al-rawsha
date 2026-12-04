<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Services\QuizService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/** The lesson quiz (API.md §3.7, gate «quiz»). The server grades; the client sends choices only. */
class QuizController extends Controller
{
    public function __construct(private QuizService $quiz) {}

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'client_event_id' => ['required', 'uuid'],
            'lesson' => ['required', 'string', 'regex:/^\d{1,2}-\d{1,2}$/'],
            'answers' => ['required', 'array', 'min:1', 'max:'.QuizService::MAX_QUESTIONS],
            'answers.*.item' => ['required', 'string', 'max:16'],
            'answers.*.dir' => ['required', 'in:ar_fa,fa_ar'],
            'answers.*.choice' => ['required', 'string', 'max:255'],
        ]);
        $lesson = (new Lesson)->resolveRouteBinding($data['lesson'])
            ?? throw ValidationException::withMessages(['lesson' => 'این درس پیدا نشد.']);
        Gate::forUser($request->user())->authorize('useStep', [$lesson, LessonStep::Quiz]);

        return response()->json(['data' => $this->quiz->grade($request->user(), $lesson, $data['client_event_id'], $data['answers'])]);
    }
}
