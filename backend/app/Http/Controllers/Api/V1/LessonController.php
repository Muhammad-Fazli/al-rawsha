<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\LessonSection;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/** Lesson steps for the current viewer, and the paid lesson-notes content (API.md §2, §3.1). */
class LessonController extends Controller
{
    public function show(Request $request, Lesson $lesson): JsonResponse
    {
        $gate = Gate::forUser($request->user('sanctum'));
        $hasVerbs = $lesson->items()->published()->where('kind', 'verb')->exists();

        $steps = array_map(function (LessonStep $step) use ($gate, $lesson, $hasVerbs) {
            if ($step === LessonStep::Verbs && ! $hasVerbs) {
                return ['step' => $step->value, 'access' => 'hidden']; // D-29
            }
            $check = $gate->inspect('useStep', [$lesson, $step]);
            if ($check->allowed()) {
                return ['step' => $step->value, 'access' => $lesson->isFree($step) ? 'free' : 'subscribed'];
            }

            return ['step' => $step->value, 'access' => 'locked',
                'reason' => $check->status() === 401 ? 'login_required' : 'subscription_required'];
        }, LessonStep::cases());

        return response()->json(['data' => [
            'key' => $lesson->key(),
            'title' => $lesson->title,
            'intro' => $lesson->intro,
            'steps' => $steps,
        ]]);
    }

    public function sections(Request $request, Lesson $lesson): JsonResponse
    {
        Gate::forUser($request->user('sanctum'))->authorize('useStep', [$lesson, LessonStep::Lesson]);

        $data = $lesson->sections()->published()->get()->map(fn (LessonSection $s) => [
            'position' => $s->position,
            'type' => $s->type,
            'title' => $s->title,
            'grammar_cat' => $s->grammar_cat,
            'body' => $s->body,
        ]);

        return response()->json(['data' => $data], options: JSON_UNESCAPED_UNICODE);
    }
}
