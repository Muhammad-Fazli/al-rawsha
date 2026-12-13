<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\SendOtpRequest;
use App\Http\Requests\Auth\VerifyOtpRequest;
use App\Services\LoginService;
use App\Services\OtpService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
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

    public function verifyOtp(VerifyOtpRequest $request, LoginService $login): JsonResponse
    {
        return response()->json(['data' => $login->login(
            $request,
            $request->validated('phone'),
            $request->validated('code'),
            $request->validated('device_name'),
        )]);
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
