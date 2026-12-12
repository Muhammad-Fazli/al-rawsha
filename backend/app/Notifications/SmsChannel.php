<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * SMS delivery (D-19). Drivers:
 *  - "log": development only, refused in production so login codes never end up in production logs.
 *  - "kavenegar": Kavenegar Verify Lookup (a template defined in the Kavenegar panel, the code passed as %token).
 */
class SmsChannel
{
    public function send(object $notifiable, Notification $notification): void
    {
        $to = $notifiable->routeNotificationFor('sms', $notification);

        match (config('otp.sms_driver')) {
            'log' => $this->log($to, $notification->toSms($notifiable)),
            'kavenegar' => $this->kavenegar($to, $notification->toSmsToken($notifiable)),
            default => throw new RuntimeException('SMS driver ['.config('otp.sms_driver').'] is not configured.'),
        };
    }

    private function log(string $to, string $text): void
    {
        if (app()->isProduction()) {
            throw new RuntimeException('The "log" SMS driver is not allowed in production; configure an SMS provider.');
        }
        Log::info("[sms] to {$to}: {$text}");
    }

    private function kavenegar(string $to, string $token): void
    {
        $key = config('otp.kavenegar.api_key');
        $template = config('otp.kavenegar.template');
        if (! $key || ! $template) {
            throw new RuntimeException('Kavenegar needs KAVENEGAR_API_KEY and KAVENEGAR_OTP_TEMPLATE.');
        }

        $response = Http::asForm()
            ->timeout(10)
            ->post("https://api.kavenegar.com/v1/{$key}/verify/lookup.json", [
                'receptor' => $to,
                'token' => $token,
                'template' => $template,
            ]);

        $status = $response->json('return.status');
        if ($status !== 200) {
            // The API key is part of the URL: never log the URL, only Kavenegar's status and message.
            throw new RuntimeException('Kavenegar refused the OTP: '.($status ?? $response->status()).' '.$response->json('return.message'));
        }
    }
}
