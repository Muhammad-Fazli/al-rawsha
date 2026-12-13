<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Item;
use App\Services\RecentItemService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * «اخیراً دیده شده» (API.md §3.4a). Idempotent: opening a word again only moves it to the front.
 * The item comes from the URL, the user from the session.
 */
class RecentItemController extends Controller
{
    public function store(Request $request, Item $item, RecentItemService $recent): Response
    {
        $recent->touch($request->user(), $item);

        return response()->noContent();
    }
}
