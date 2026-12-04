<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Http\Requests\Study\ReviewRequest;
use App\Models\Item;
use App\Models\Lesson;
use App\Services\LearnerState;
use App\Services\StudyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

/** Leitner and study rounds (API.md §3.5; D-20, D-22, D-34, D-35). */
class StudyController extends Controller
{
    public function __construct(private StudyService $study) {}

    public function addCards(Request $request): JsonResponse
    {
        $data = $request->validate(['items' => ['required', 'array', 'min:1', 'max:500'], 'items.*' => ['string', 'max:16']]);

        return response()->json(['data' => ['added' => $this->study->addCards($request->user(), $data['items'])]]);
    }

    public function removeCard(Request $request, Item $item): Response
    {
        $this->study->removeCard($request->user(), $item);

        return response()->noContent();
    }

    public function review(ReviewRequest $request): JsonResponse
    {
        $review = $request->review();
        $lesson = null;
        if ($review['round']['deck'] === 'lesson') {
            // Only the lesson deck follows the step lock (D-35).
            $lesson = (new Lesson)->resolveRouteBinding($review['round']['lesson'])
                ?? throw ValidationException::withMessages(['round.lesson' => 'این درس پیدا نشد.']);
            Gate::forUser($request->user())->authorize('useStep', [$lesson, LessonStep::Flashcards]);
        }

        return response()->json(['data' => $this->study->review($request->user(), $review, $lesson)]);
    }

    public function finishRound(Request $request, string $uuid, LearnerState $state): JsonResponse
    {
        return response()->json(['data' => $this->study->finishRound($request->user(), $uuid, $state)]);
    }
}
