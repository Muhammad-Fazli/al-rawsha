<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\CatalogService;
use Illuminate\Http\JsonResponse;

/** GET /api/v1/catalog — public structure of the course (API.md §3.1). Same for every viewer. */
class CatalogController extends Controller
{
    public function __invoke(CatalogService $catalog): JsonResponse
    {
        return response()->json(['data' => $catalog->build()], options: JSON_UNESCAPED_UNICODE);
    }
}
