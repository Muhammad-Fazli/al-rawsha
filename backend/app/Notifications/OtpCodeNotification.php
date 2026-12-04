<?php

namespace App\Notifications;

use Illuminate\Notifications\Notification;

class OtpCodeNotification extends Notification
{
    public function __construct(public readonly string $code) {}

    public function via(object $notifiable): array
    {
        return [SmsChannel::class];
    }

    public function toSms(object $notifiable): string
    {
        return "کد ورود الروشه: {$this->code}";
    }
}
