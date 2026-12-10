<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\BookChapterController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\ItemController;
use App\Http\Controllers\Api\V1\LessonController;
use App\Http\Controllers\Api\V1\LessonProgressController;
use App\Http\Controllers\Api\V1\MeController;
use App\Http\Controllers\Api\V1\ProfilePhotoController;
use App\Http\Controllers\Api\V1\QuizController;
use App\Http\Controllers\Api\V1\RecentItemController;
use App\Http\Controllers\Api\V1\SavedItemController;
use App\Http\Controllers\Api\V1\StudyController;
use Illuminate\Support\Facades\Route;

// Contract: docs/architecture/API.md. Stages 1–6 (ARCHITECTURE.md §16).
Route::prefix('v1')->group(function () {
    // Public content
    // Revalidated on every load (ETag), so a publish in the panel shows at once (D-50).
    Route::middleware('cache.headers:public;no_cache;etag')->group(function () {
        Route::get('catalog', CatalogController::class);
        Route::get('items', ItemController::class);
        Route::get('books/{book}/chapters/{number}', BookChapterController::class)->whereNumber('number');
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
            Route::put('me/recent/{item}', [RecentItemController::class, 'store']);
        });

        // Leitner and rounds (stage 5). A round of 20 cards is 20 reviews + 1 finish.
        Route::middleware('throttle:240,1')->group(function () {
            Route::post('me/cards', [StudyController::class, 'addCards']);
            Route::delete('me/cards/{item}', [StudyController::class, 'removeCard']);
            Route::post('me/reviews', [StudyController::class, 'review']);
            Route::post('me/rounds/{uuid}/finish', [StudyController::class, 'finishRound'])->whereUuid('uuid');
        });

        // Lesson progress and the quiz (stage 6, API.md §3.6–§3.7). Gated per step (D-24, D-25).
        Route::middleware('throttle:240,1')->group(function () {
            Route::post('me/lessons/{lesson}/open', [LessonProgressController::class, 'open']);
            Route::post('me/lessons/{lesson}/complete', [LessonProgressController::class, 'complete']);
            Route::delete('me/lessons/{lesson}/complete', [LessonProgressController::class, 'uncomplete']);
            Route::post('me/quizzes', [QuizController::class, 'store']);
        });
    });
});
