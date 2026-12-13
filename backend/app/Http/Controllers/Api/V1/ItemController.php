<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\ItemCatalog;
use Illuminate\Http\JsonResponse;

/** GET /api/v1/items — the whole public item dataset (G1-09, D-13); see ItemCatalog for its compact shape. */
class ItemController extends Controller
{
    public function __invoke(ItemCatalog $items): JsonResponse
    {
        return response()->json(['data' => $items->all()], options: JSON_UNESCAPED_UNICODE);
    }
}
