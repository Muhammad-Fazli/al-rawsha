<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET /api/v1/me (API.md §3.3). Stage 2 returns the account and subscription; the learning
 * stats and needs_local_import join as their tables arrive (stages 3–5).
 */
class MeController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(['data' => [
            'user' => new UserResource($user),
            'subscription' => ['active' => $user->hasActiveSubscription(), 'ends_at' => null],
        ]]);
    }
}
