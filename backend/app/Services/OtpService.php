<?php

namespace App\Services;

use App\Exceptions\OtpFailed;
use App\Models\OtpCode;
use App\Notifications\OtpCodeNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

/** Issues and checks phone login codes (G1-04). The plain code only ever leaves through the SMS channel. */
class OtpService
{
    public function send(string $phone, string $purpose, ?string $ip): void
    {
        $length = config('otp.length');
        $code = str_pad((string) random_int(0, 10 ** $length - 1), $length, '0', STR_PAD_LEFT);

        DB::transaction(function () use ($phone, $purpose, $ip, $code) {
            // A new code replaces any earlier one for the same number and purpose.
            OtpCode::where(compact('phone', 'purpose'))->whereNull('consumed_at')->update(['consumed_at' => now()]);
            OtpCode::create([
                'phone' => $phone,
                'purpose' => $purpose,
                'code_hash' => Hash::make($code),
                'expires_at' => now()->addSeconds(config('otp.ttl_seconds')),
                'ip' => $ip,
            ]);
        });

        Notification::route('sms', $phone)->notify(new OtpCodeNotification($code));
    }

    /** Consumes the code or throws OtpFailed. */
    public function verify(string $phone, string $purpose, string $code): void
    {
        $failure = DB::transaction(function () use ($phone, $purpose, $code) {
            $otp = OtpCode::where(compact('phone', 'purpose'))->whereNull('consumed_at')
                ->latest('id')->lockForUpdate()->first();
            $max = config('otp.max_attempts');

            if (! $otp || $otp->expires_at->isPast() || $otp->attempts >= $max) {
                return OtpFailed::expired();
            }
            if (! Hash::check($code, $otp->code_hash)) {
                $otp->increment('attempts');

                return $otp->attempts >= $max ? OtpFailed::expired() : OtpFailed::invalid($max - $otp->attempts);
            }
            $otp->update(['consumed_at' => now()]);

            return null;
        });

        // Thrown after commit so the attempt counter is saved.
        if ($failure) {
            throw $failure;
        }
    }
}
