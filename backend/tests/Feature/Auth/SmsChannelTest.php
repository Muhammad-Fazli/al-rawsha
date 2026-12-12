<?php

namespace Tests\Feature\Auth;

use App\Notifications\OtpCodeNotification;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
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

    private function useKavenegar(): void
    {
        config(['otp.sms_driver' => 'kavenegar', 'otp.kavenegar.api_key' => 'test-key', 'otp.kavenegar.template' => 'alrawsha-otp']);
    }

    public function test_kavenegar_sends_the_code_through_verify_lookup(): void
    {
        $this->useKavenegar();
        Http::fake(['api.kavenegar.com/*' => Http::response(['return' => ['status' => 200, 'message' => 'تایید شد'], 'entries' => []])]);

        Notification::route('sms', '09121234567')->notify(new OtpCodeNotification('123456'));

        Http::assertSent(fn (Request $r) => $r->url() === 'https://api.kavenegar.com/v1/test-key/verify/lookup.json'
            && $r['receptor'] === '09121234567' && $r['token'] === '123456' && $r['template'] === 'alrawsha-otp');
    }

    public function test_kavenegar_errors_are_raised_without_the_key(): void
    {
        $this->useKavenegar();
        Http::fake(['api.kavenegar.com/*' => Http::response(['return' => ['status' => 424, 'message' => 'الگو یافت نشد'], 'entries' => null], 424)]);

        try {
            Notification::route('sms', '09121234567')->notify(new OtpCodeNotification('123456'));
            $this->fail('Expected an exception.');
        } catch (RuntimeException $e) {
            $this->assertStringContainsString('424', $e->getMessage());
            $this->assertStringNotContainsString('test-key', $e->getMessage());
        }
    }

    public function test_kavenegar_needs_key_and_template(): void
    {
        config(['otp.sms_driver' => 'kavenegar', 'otp.kavenegar.api_key' => null]);
        Http::fake();

        $this->expectException(RuntimeException::class);
        Notification::route('sms', '09121234567')->notify(new OtpCodeNotification('123456'));
    }
}
