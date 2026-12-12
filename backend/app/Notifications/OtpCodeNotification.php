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

    /** The value sent as %token to a provider template (the template holds the wording). */
    public function toSmsToken(object $notifiable): string
    {
        return $this->code;
    }
}
