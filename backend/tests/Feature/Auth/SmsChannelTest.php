<?php

namespace Tests\Feature\Auth;

use App\Notifications\OtpCodeNotification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use RuntimeException;
use Tests\TestCase;

class SmsChannelTest extends TestCase
{
    public function test_the_log_driver_writes_the_code_in_development(): void
    {
        Log::spy();

        Notification::route('sms', '09121234567')->notify(new OtpCodeNotification('123456'));

        Log::shouldHaveReceived('info')->with('[sms] to 09121234567: کد ورود الروشه: 123456');
    }

    public function test_the_log_driver_is_refused_in_production(): void
    {
        $this->app->detectEnvironment(fn () => 'production');

        $this->expectException(RuntimeException::class);
        Notification::route('sms', '09121234567')->notify(new OtpCodeNotification('123456'));
    }
}
