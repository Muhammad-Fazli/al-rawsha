<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

/**
 * GET /api/v1/items — the whole public item dataset (G1-09, D-13), in the frontend's compact
 * shape so offline search and "word of the day" keep working. Empty fields are omitted.
 */
class ItemController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $rows = DB::table('items')
            ->join('lessons', 'lessons.id', '=', 'items.lesson_id')
            ->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->orderBy('items.rank')
            ->get(['items.public_id', 'items.arabic', 'items.meaning', 'items.kind', 'levels.number as l',
                'lessons.number as h', 'items.examples', 'items.plural', 'items.verb_pattern']);

        $data = $rows->map(fn ($r) => array_filter([
            'id' => $r->public_id,
            'a' => $r->arabic,
            'm' => $r->meaning,
            's' => $r->kind,
            'l' => (int) $r->l,
            'h' => (int) $r->h,
            'e' => $r->examples ? json_decode($r->examples, true) : [],
            'pl' => $r->plural,
            'p' => $r->verb_pattern,
        ], fn ($v) => $v !== null));

        return response()->json(['data' => $data], options: JSON_UNESCAPED_UNICODE);
    }
}
