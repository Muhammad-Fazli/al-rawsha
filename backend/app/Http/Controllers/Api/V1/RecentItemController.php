<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * «اخیراً دیده شده» (API.md §3.4a). Idempotent: opening a word again only moves it to the front.
 * The list is capped at config('learning.recent_max') per learner; the item comes from the URL, the user from the session.
 */
class RecentItemController extends Controller
{
    public function store(Request $request, Item $item): Response
    {
        $uid = $request->user()->id;
        DB::table('recent_items')->upsert(
            [['user_id' => $uid, 'item_id' => $item->id, 'viewed_at' => now()]],
            ['user_id', 'item_id'],
            ['viewed_at'],
        );

        $keep = DB::table('recent_items')->where('user_id', $uid)->orderByDesc('viewed_at')->orderByDesc('item_id')
            ->limit((int) config('learning.recent_max', 20))->pluck('item_id');
        DB::table('recent_items')->where('user_id', $uid)->whereNotIn('item_id', $keep)->delete();

        return response()->noContent();
    }
}
