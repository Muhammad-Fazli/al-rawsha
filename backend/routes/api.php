<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\ItemController;
use App\Http\Controllers\Api\V1\LessonController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Api\V1\ProfilePhotoController;
use App\Http\Controllers\Api\V1\SavedItemController;
use Illuminate\Support\Facades\Route;

// Contract: docs/architecture/API.md. Stages 1–4 (ARCHITECTURE.md §16).
Route::prefix('v1')->group(function () {
    // Public content
    Route::middleware('cache.headers:public;max_age=3600;etag')->group(function () {
        Route::get('catalog', CatalogController::class);
        Route::get('items', ItemController::class);
    });
    Route::get('lessons/{lesson}', [LessonController::class, 'show']);
    Route::get('lessons/{lesson}/sections', [LessonController::class, 'sections']);

    // Phone login
    Route::post('auth/otp', [AuthController::class, 'sendOtp'])->middleware('throttle:otp-send');
    Route::post('auth/otp/verify', [AuthController::class, 'verifyOtp'])->middleware('throttle:otp-verify');

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);
        Route::get('me', [MeController::class, 'show']);
        Route::patch('me', [MeController::class, 'update']);
        Route::get('me/state', [MeController::class, 'state']);
        Route::post('me/import', [MeController::class, 'import'])->middleware('throttle:10,1');

        Route::get('me/photo', [ProfilePhotoController::class, 'show'])->name('me.photo');
        Route::post('me/photo', [ProfilePhotoController::class, 'store'])->middleware('throttle:10,1');
        Route::delete('me/photo', [ProfilePhotoController::class, 'destroy']);

        // My Words (stage 4). Generous limit: a reconnecting device replays its offline queue.
        Route::middleware('throttle:120,1')->group(function () {
            Route::put('me/saved/{item}', [SavedItemController::class, 'store']);
            Route::delete('me/saved/{item}', [SavedItemController::class, 'destroy']);
        });
    });
});
