<?php

namespace App\Http\Controllers\Api\V1;

use App\Enums\ContentStatus;
use App\Enums\WordRole;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * GET /api/v1/items — the whole public item dataset (G1-09, D-13), in the frontend's compact
 * shape so offline search and "word of the day" keep working. Empty fields are omitted (`ef`: Persian translations parallel to `e`).
 * Only published items of published lessons and levels (D-44); a word without a lesson (D-52) has
 * no `h` and takes its level from the item. `tp` is its published topic's slug.
 */
class ItemController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $published = ContentStatus::Published->value;
        $images = Storage::disk(config('content.images.disk'));

        $rows = DB::table('items')
            ->leftJoin('lessons', 'lessons.id', '=', 'items.lesson_id')
            ->join('levels', 'levels.id', '=', DB::raw('COALESCE(lessons.level_id, items.level_id)'))
            ->leftJoin('topics', fn ($j) => $j->on('topics.id', '=', 'items.topic_id')->where('topics.status', $published))
            ->leftJoin('phrase_categories', fn ($j) => $j->on('phrase_categories.id', '=', 'items.phrase_category_id')
                ->where('phrase_categories.status', $published))
            ->where('items.status', $published)
            ->where(fn ($q) => $q->whereNull('items.lesson_id')->orWhere('lessons.status', $published))
            ->where('levels.status', $published)
            ->orderBy('items.rank')
            ->get(['items.public_id', 'items.arabic', 'items.meaning', 'items.kind', 'levels.number as l',
                'lessons.number as h', 'items.position', 'items.examples', 'items.example_translations', 'items.plural', 'items.verb_pattern',
                'items.image_path', 'items.role', 'phrase_categories.slug as phrase_category', 'topics.slug as topic', 'items.subtopic', 'items.vocab_parent']);

        $data = $rows->map(fn ($r) => array_filter([
            'id' => $r->public_id,
            'a' => $r->arabic,
            'm' => $r->meaning,
            's' => $r->kind,
            'l' => (int) $r->l,
            'h' => $r->h === null ? null : (int) $r->h,
            'o' => (int) $r->position,
            'e' => $r->examples ? json_decode($r->examples, true) : [],
            'ef' => $r->example_translations ? json_decode($r->example_translations, true) : null,
            'pl' => $r->plural,
            'p' => $r->verb_pattern,
            'img' => $r->image_path ? $images->url($r->image_path) : null,
            'tp' => $r->topic,
            'st' => $r->topic ? $r->subtopic : null, // D-53: sub-topic slug, and the word shown in its place
            'u' => $r->vocab_parent,
            'pc' => $r->phrase_category,
            'r' => $r->role ? WordRole::from($r->role)->getLabel() : null,
        ], fn ($v) => $v !== null));

        return response()->json(['data' => $data], options: JSON_UNESCAPED_UNICODE);
    }
}
