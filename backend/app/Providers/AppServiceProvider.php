<?php

namespace App\Providers;

use App\Support\Phone;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        // Sending login codes (G2-06): per number and per IP, all values from config/otp.php.
        RateLimiter::for('otp-send', function (Request $request) {
            $phone = Phone::normalize($request->input('phone'));

            return [
                Limit::perSecond(1, config('otp.resend_seconds'))->by('otp:phone:'.$phone),
                Limit::perHour(config('otp.per_phone_per_hour'))->by('otp:phone-hour:'.$phone),
                Limit::perHour(config('otp.per_ip_per_hour'))->by('otp:ip:'.$request->ip()),
            ];
        });

        // Checking codes: each code already allows only 5 tries; this only slows down scripted guessing.
        RateLimiter::for('otp-verify', fn (Request $request) => Limit::perMinute(10)->by('otp:verify:'.$request->ip()));
    }
}
