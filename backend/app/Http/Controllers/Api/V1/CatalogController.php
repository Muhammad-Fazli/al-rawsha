<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\Level;
use App\Models\Topic;
use Illuminate\Http\JsonResponse;

/** GET /api/v1/catalog — public structure of the course (API.md §3.1). Same for every viewer. */
class CatalogController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $counts = Item::query()->published()->selectRaw('lesson_id, kind, COUNT(*) as n')->groupBy('lesson_id', 'kind')
            ->get()->groupBy('lesson_id');
        $levels = Level::query()->published()->orderBy('number')
            ->with([
                'lessons' => fn ($q) => $q->published(),
                'lessons.sections' => fn ($q) => $q->published()->select('id', 'lesson_id', 'position', 'type', 'title', 'grammar_cat'),
            ])->get();
        $keys = []; // lesson id => "l-h"
        foreach ($levels as $lv) {
            foreach ($lv->lessons as $ls) {
                $keys[$ls->id] = $lv->number.'-'.$ls->number;
            }
        }

        $data = $levels->map(fn (Level $lv) => [
            'number' => $lv->number,
            'title' => $lv->title,
            'intro' => $lv->intro,
            'lessons' => $lv->lessons->map(function (Lesson $ls) use ($counts, $keys) {
                $byKind = ($counts[$ls->id] ?? collect())->pluck('n', 'kind');

                return [
                    'key' => $keys[$ls->id],
                    'number' => $ls->number,
                    'position' => $ls->position,
                    'title' => $ls->title,
                    'intro' => $ls->intro,
                    'sections' => $ls->sections->map->only('position', 'type', 'title', 'grammar_cat')->values(),
                    'counts' => collect(['word', 'idiom', 'sentence', 'verb'])->mapWithKeys(fn ($k) => [$k => (int) ($byKind[$k] ?? 0)]),
                    'free_steps' => $ls->free_steps,
                ];
            })->values(),
        ])->values();

        $topics = Topic::query()->published()->orderBy('position')->with('lessons:lessons.id')->get()->map(fn (Topic $t) => [
            'slug' => $t->slug,
            'title' => $t->title,
            'icon' => $t->icon,
            'lessons' => $t->lessons->map(fn ($ls) => $keys[$ls->id] ?? null)->filter()->values(),
        ]);

        return response()->json(['data' => ['levels' => $data, 'topics' => $topics]], options: JSON_UNESCAPED_UNICODE);
    }
}
