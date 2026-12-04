<?php

namespace Tests\Feature\Auth;

use App\Models\OtpCode;
use App\Models\User;
use App\Notifications\OtpCodeNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class OtpLoginTest extends TestCase
{
    use RefreshDatabase;

    private const PHONE = '09121234567';

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
    }

    /** Asks for a code and returns the plain code that was "sent" by SMS. */
    private function requestCode(string $phone = self::PHONE): string
    {
        $this->postJson('/api/v1/auth/otp', ['phone' => $phone])->assertOk();
        $code = null;
        Notification::assertSentOnDemand(OtpCodeNotification::class, function ($n) use (&$code) {
            $code = $n->code;

            return true;
        });

        return $code;
    }

    private function verify(string $code, array $extra = ['device_name' => 'test'])
    {
        return $this->postJson('/api/v1/auth/otp/verify', ['phone' => self::PHONE, 'code' => $code, ...$extra]);
    }

    public function test_sending_a_code_normalises_the_number_and_stores_only_a_hash(): void
    {
        $this->postJson('/api/v1/auth/otp', ['phone' => '+98 912 123 ۴۵۶۷'])->assertOk()
            ->assertExactJson(['data' => ['resend_in' => 120, 'expires_in' => 120]]);

        $otp = OtpCode::sole();
        $this->assertSame(self::PHONE, $otp->phone);
        Notification::assertSentOnDemand(OtpCodeNotification::class, function ($n, $channels, $notifiable) use ($otp) {
            return $notifiable->routes['sms'] === self::PHONE
                && preg_match('/^\d{6}$/', $n->code)
                && $otp->code_hash !== $n->code
                && password_verify($n->code, $otp->code_hash);
        });
    }

    public function test_an_invalid_number_is_rejected_in_persian(): void
    {
        $this->postJson('/api/v1/auth/otp', ['phone' => '0812'])->assertStatus(422)
            ->assertJsonPath('code', 'validation_failed')
            ->assertJsonPath('errors.phone.0', 'شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.');
    }

    public function test_a_second_code_within_the_resend_window_is_rate_limited(): void
    {
        $this->requestCode();

        $this->postJson('/api/v1/auth/otp', ['phone' => self::PHONE])->assertStatus(429)
            ->assertJsonPath('code', 'too_many_requests')
            ->assertJsonPath('retry_after', fn ($s) => $s > 0 && $s <= 120);
    }

    public function test_a_correct_code_creates_the_account_once_and_returns_a_token(): void
    {
        $token = $this->verify($this->requestCode())->assertOk()
            ->assertJsonPath('data.created', true)
            ->assertJsonPath('data.user.phone', self::PHONE)
            ->json('data.token');

        $this->assertNotNull(User::where('phone', self::PHONE)->value('phone_verified_at'));
        $this->getJson('/api/v1/me', ['Authorization' => "Bearer $token"])->assertOk()
            ->assertJsonPath('data.user.phone', self::PHONE)
            ->assertJsonPath('data.subscription.active', false);

        $this->travel(3)->minutes();
        $this->verify($this->requestCode())->assertOk()->assertJsonPath('data.created', false);
        $this->assertDatabaseCount('users', 1);
    }

    public function test_wrong_codes_count_down_and_then_the_code_dies(): void
    {
        $code = $this->requestCode();
        $wrong = $code === '000000' ? '111111' : '000000';

        $this->verify($wrong)->assertStatus(422)->assertJson(['code' => 'otp_invalid', 'attempts_left' => 4]);
        foreach (range(1, 3) as $_) {
            $this->verify($wrong);
        }
        $this->verify($wrong)->assertJson(['code' => 'otp_expired', 'attempts_left' => 0]);
        $this->verify($code)->assertJsonPath('code', 'otp_expired'); // even the right code is now dead
        $this->assertDatabaseCount('users', 0);
    }

    public function test_a_code_expires_after_two_minutes_and_cannot_be_reused(): void
    {
        $code = $this->requestCode();
        $this->travel(121)->seconds();
        $this->verify($code)->assertStatus(422)->assertJsonPath('code', 'otp_expired');

        $code = $this->requestCode();
        $this->verify($code)->assertOk();
        $this->verify($code)->assertJsonPath('code', 'otp_expired');
    }

    public function test_a_new_code_replaces_the_previous_one(): void
    {
        $old = $this->requestCode();
        $this->travel(3)->minutes();
        Notification::fake();
        $new = $this->requestCode();

        if ($old !== $new) {
            $this->verify($old)->assertJsonPath('code', 'otp_invalid');
        }
        $this->verify($new)->assertOk();
    }

    public function test_the_browser_app_gets_a_session_instead_of_a_token(): void
    {
        $code = $this->requestCode();

        $this->withHeader('Origin', 'http://localhost:5173')
            ->postJson('/api/v1/auth/otp/verify', ['phone' => self::PHONE, 'code' => $code])
            ->assertOk()->assertJsonMissingPath('data.token');

        $this->assertTrue(Auth::guard('web')->check());
    }

    public function test_a_non_browser_client_must_name_its_device(): void
    {
        $this->verify($this->requestCode(), [])->assertStatus(422)->assertJsonValidationErrors('device_name');
    }

    public function test_logout_revokes_the_token(): void
    {
        $token = $this->verify($this->requestCode())->json('data.token');

        $this->postJson('/api/v1/auth/logout', [], ['Authorization' => "Bearer $token"])->assertNoContent();

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/me', ['Authorization' => "Bearer $token"])->assertStatus(401)->assertJsonPath('code', 'unauthenticated');
    }
}
