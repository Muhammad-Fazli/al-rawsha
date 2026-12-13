<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\LessonStep;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Services\LessonAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/** Lesson steps for the current viewer, and the paid lesson-notes content (API.md §2, §3.1). */
class LessonController extends Controller
{
    public function show(Request $request, Lesson $lesson, LessonAccess $access): JsonResponse
    {
        return response()->json(['data' => [
            'key' => $lesson->key(),
            'title' => $lesson->title,
            'intro' => $lesson->intro,
            'steps' => $access->steps($request->user('sanctum'), $lesson),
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
