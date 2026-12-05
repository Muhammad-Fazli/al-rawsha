<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Me\ImportLocalRequest;
use App\Http\Requests\Me\UpdateProfileRequest;
use App\Http\Resources\UserResource;
use App\Models\City;
use App\Models\Province;
use App\Services\LearnerState;
use App\Services\LocalImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

/** The signed-in learner's own account and data (API.md §3.3, §3.8; D-36 … D-40). */
class MeController extends Controller
{
    public function show(Request $request, LearnerState $state): JsonResponse
    {
        return response()->json(['data' => $this->me($request, $state)]);
    }

    public function update(UpdateProfileRequest $request, LearnerState $state): JsonResponse
    {
        $user = $request->user();
        $data = $request->validated();

        $user->fill(Arr::only($data, ['first_name', 'last_name', 'avatar', 'birth_year']));
        if (array_key_exists('settings', $data)) {
            $user->settings = [...($user->settings ?? []), ...$data['settings']];
        }
        if (array_key_exists('province', $data)) {
            $user->province_id = $data['province'] ? Province::where('name', $data['province'])->value('id') : null;
            if (! array_key_exists('city', $data)) {
                $user->city_id = null; // a new province clears the old city
            }
        }
        if (array_key_exists('city', $data)) {
            $city = $data['city'] ? City::where('code', $data['city'])->first() : null;
            $user->city_id = $city?->id;
            $user->province_id = $city?->province_id ?? $user->province_id;
        }
        $user->save();

        return response()->json(['data' => $this->me($request, $state)]);
    }

    public function state(Request $request, LearnerState $state): JsonResponse
    {
        return response()->json(['data' => $state->state($request->user())]);
    }

    public function import(ImportLocalRequest $request, LocalImportService $import, LearnerState $state): JsonResponse
    {
        $summary = $import->import($request->user(), $request->validated());

        return response()->json(['data' => [
            'summary' => $summary,
            'user' => new UserResource($request->user()->refresh()),
            'state' => $state->state($request->user()),
        ]]);
    }

    private function me(Request $request, LearnerState $state): array
    {
        $user = $request->user()->load('province', 'city'); // fresh: update() may have just changed them

        return [
            'user' => new UserResource($user),
            'subscription' => ['active' => $user->hasActiveSubscription(), 'ends_at' => $user->subscriptionEndsAt()?->toIso8601ZuluString()],
            'stats' => $state->stats($user),
        ];
    }
}
