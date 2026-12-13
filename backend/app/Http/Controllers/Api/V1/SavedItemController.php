<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Services\SavedItemService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * «کلمات من» (API.md §3.4). Both verbs are idempotent, so the offline queue (sf:outbox) can resend
 * them safely; the item comes from the URL (public_id), the user only from the session/token.
 */
class SavedItemController extends Controller
{
    public function store(Request $request, Item $item, SavedItemService $saved): Response
    {
        $saved->save($request->user(), $item);

        return response()->noContent();
    }

    public function destroy(Request $request, Item $item, SavedItemService $saved): Response
    {
        $saved->remove($request->user(), $item);

        return response()->noContent();
    }
}
