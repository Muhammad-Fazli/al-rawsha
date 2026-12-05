<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SendOtpRequest;
use App\Http\Requests\Auth\VerifyOtpRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

/** Phone login (API.md §3.2, D-19, G1-03, G1-04). */
class AuthController extends Controller
{
    public function sendOtp(SendOtpRequest $request, OtpService $otp): JsonResponse
    {
        // Same answer whether or not the number already has an account.
        $otp->send($request->validated('phone'), $request->validated('purpose'), $request->ip());

        return response()->json(['data' => [
            'resend_in' => config('otp.resend_seconds'),
            'expires_in' => config('otp.ttl_seconds'),
        ]]);
    }

    public function verifyOtp(VerifyOtpRequest $request, OtpService $otp): JsonResponse
    {
        $device = $request->validated('device_name');
        if (! $device && ! $request->hasSession()) {
            // Not a browser on an allowed origin: a token client must name its device.
            throw ValidationException::withMessages(['device_name' => 'برای ورود بدون مرورگر، نام دستگاه لازم است.']);
        }

        $otp->verify($request->validated('phone'), 'login', $request->validated('code'));

        $user = User::firstOrCreate(['phone' => $request->validated('phone')]);
        $user->phone_verified_at ??= now();
        $user->last_login_at = now(); // shown to admins (D-46)
        $user->save();

        $data = ['user' => new UserResource($user), 'created' => $user->wasRecentlyCreated];
        if ($device) {
            $data['token'] = $user->createToken($device)->plainTextToken;
        } else {
            Auth::guard('web')->login($user, remember: true);
            $request->session()->regenerate();
        }

        return response()->json(['data' => $data]);
    }

    public function logout(Request $request): Response
    {
        $token = $request->user()->currentAccessToken();
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        } else {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->noContent();
    }
}
