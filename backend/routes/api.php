<?php

use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\ItemController;
use App\Http\Controllers\Api\V1\LessonController;
use Illuminate\Support\Facades\Route;

// Contract: docs/architecture/API.md. Stage 1 — public content (ARCHITECTURE.md §16).
Route::prefix('v1')->group(function () {
    Route::middleware('cache.headers:public;max_age=3600;etag')->group(function () {
        Route::get('catalog', CatalogController::class);
        Route::get('items', ItemController::class);
    });

    Route::get('lessons/{lesson}', [LessonController::class, 'show']);
    Route::get('lessons/{lesson}/sections', [LessonController::class, 'sections']);
});
