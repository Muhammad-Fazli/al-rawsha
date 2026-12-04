<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\ItemController;
use App\Http\Controllers\Api\V1\LessonController;
use App\Http\Controllers\Api\V1\MeController;
use Illuminate\Support\Facades\Route;

// Contract: docs/architecture/API.md. Stages 1–2 (ARCHITECTURE.md §16).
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
    });
});
