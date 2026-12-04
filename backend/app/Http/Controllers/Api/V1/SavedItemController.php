<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * «کلمات من» (API.md §3.4). Both verbs are idempotent, so the offline queue (sf:outbox) can resend
 * them safely; the item comes from the URL (public_id), the user only from the session/token.
 */
class SavedItemController extends Controller
{
    public function store(Request $request, Item $item): Response
    {
        DB::table('saved_items')->insertOrIgnore([
            'user_id' => $request->user()->id,
            'item_id' => $item->id,
            'created_at' => now(),
        ]);

        return response()->noContent();
    }

    public function destroy(Request $request, Item $item): Response
    {
        DB::table('saved_items')->where(['user_id' => $request->user()->id, 'item_id' => $item->id])->delete();

        return response()->noContent();
    }
}
