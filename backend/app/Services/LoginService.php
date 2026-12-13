<?php

namespace App\Services;

use App\Http\Resources\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

/** Phone login after the code is checked (API.md §3.2, D-19): find or create the user, then a token or a session. */
class LoginService
{
    public function __construct(private OtpService $otp) {}

    /**
     * @return array{user: UserResource, created: bool, token?: string}
     *
     * @throws ValidationException when a client without a browser session names no device
     */
    public function login(Request $request, string $phone, string $code, ?string $device): array
    {
        if (! $device && ! $request->hasSession()) {
            // Not a browser on an allowed origin: a token client must name its device.
            throw ValidationException::withMessages(['device_name' => 'برای ورود بدون مرورگر، نام دستگاه لازم است.']);
        }

        $this->otp->verify($phone, 'login', $code);

        $user = User::firstOrCreate(['phone' => $phone]);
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

        return $data;
    }
}
