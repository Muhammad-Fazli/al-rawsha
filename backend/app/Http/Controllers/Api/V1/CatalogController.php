<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Book;
use App\Models\Character;
use App\Models\GrammarCategory;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\Level;
use App\Models\PhraseCategory;
use App\Models\Shelf;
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

        return response()->json(['data' => [
            'levels' => $data,
            'topics' => $topics,
            ...$this->groups(),
            ...$this->reading(),
        ]], options: JSON_UNESCAPED_UNICODE);
    }

    /** Phrase and grammar groups, in display order (D-50). */
    private function groups(): array
    {
        return [
            'phrase_categories' => PhraseCategory::query()->published()->orderBy('position')->get(['slug', 'title']),
            'grammar_categories' => GrammarCategory::query()->published()->orderBy('position')->get(['number', 'title']),
        ];
    }

    /** Characters, shelves and books with their chapter titles; chapter bodies load on demand (D-50). */
    private function reading(): array
    {
        $characters = Character::query()->published()->orderBy('position')->get()->mapWithKeys(fn (Character $c) => [$c->slug => [
            'name' => $c->name,
            'name_is_arabic' => $c->name_is_arabic,
            'look' => $c->look,
            'photo' => $c->photo,
            'photo_position' => $c->photo_position,
        ]]);
        $books = Book::query()->published()->orderBy('position')
            ->with(['shelf:id,slug', 'chapters' => fn ($q) => $q->published()->select('id', 'book_id', 'number', 'title', 'title_fa')])
            ->get()->map(fn (Book $b) => [
                'slug' => $b->slug,
                'shelf' => $b->shelf->slug,
                'title' => $b->title,
                'title_fa' => $b->title_fa,
                'blurb' => $b->blurb,
                'cover' => $b->cover,
                'people' => $b->people,
                'chapters' => $b->chapters->map->only('number', 'title', 'title_fa')->values(),
            ]);

        return [
            'characters' => $characters,
            'shelves' => Shelf::query()->published()->orderBy('position')->get(['slug', 'title', 'subtitle']),
            'books' => $books,
        ];
    }
}
