<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
use RuntimeException;

/**
 * SMS delivery (D-19). The provider is not chosen yet, so the only driver is "log" (development).
 * It is refused in production so login codes can never end up in production logs.
 */
class SmsChannel
{
    public function send(object $notifiable, Notification $notification): void
    {
        $to = $notifiable->routeNotificationFor('sms', $notification);
        $text = $notification->toSms($notifiable);

        match (config('otp.sms_driver')) {
            'log' => $this->log($to, $text),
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
}
