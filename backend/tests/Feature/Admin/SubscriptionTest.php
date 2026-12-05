<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Exceptions\RuleViolation;
use App\Models\Plan;
use App\Models\User;
use App\Notifications\OtpCodeNotification;
use App\Services\SubscriptionService;
use App\Support\LearnerOverview;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

class SubscriptionTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private SubscriptionService $subscriptions;

    private User $admin;

    private User $learner;

    private Plan $month;

    protected function setUp(): void
    {
        parent::setUp();
        $this->subscriptions = app(SubscriptionService::class);
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
        $this->learner = User::factory()->create();
        $this->month = Plan::create(['name' => 'یک‌ماهه', 'duration_days' => 30, 'price_toman' => 300000]);
    }

    public function test_a_grant_unlocks_paid_lesson_steps(): void
    {
        $this->importFixture();
        $this->actingAs($this->learner)->getJson('/api/v1/lessons/1-2/sections')->assertForbidden();

        $this->subscriptions->grant($this->learner, $this->month, $this->admin, 'هدیه');

        $this->actingAs($this->learner)->getJson('/api/v1/lessons/1-2/sections')->assertOk();
        $this->actingAs($this->learner)->getJson('/api/v1/me')
            ->assertJsonPath('data.subscription.active', true)
            ->assertJsonPath('data.subscription.ends_at', now()->addDays(30)->toIso8601ZuluString());
    }

    public function test_a_second_grant_starts_when_the_current_one_ends(): void
    {
        $this->travelTo(now()->startOfSecond());
        $first = $this->subscriptions->grant($this->learner, $this->month, $this->admin);
        $this->travel(20)->days();

        $second = $this->subscriptions->grant($this->learner, $this->month, $this->admin);

        $this->assertEquals($first->ends_at, $second->starts_at);
        $this->assertEquals($first->starts_at->copy()->addDays(60), $this->learner->subscriptionEndsAt());
        $this->assertSame($this->admin->id, $second->granted_by);
    }

    public function test_revoking_ends_access_now_and_cancels_queued_extensions(): void
    {
        $this->subscriptions->grant($this->learner, $this->month, $this->admin);
        $queued = $this->subscriptions->grant($this->learner, $this->month, $this->admin);

        $count = $this->subscriptions->revoke($this->learner, $this->admin, 'اشتباه');

        $this->assertSame(2, $count);
        $this->assertFalse($this->learner->hasActiveSubscription());
        $this->assertNull($this->learner->subscriptionEndsAt());
        $this->assertEquals($queued->starts_at, $queued->fresh()->ends_at);
        $this->assertDatabaseCount('subscriptions', 2);
    }

    public function test_inactive_plans_cannot_be_granted_and_revoking_nothing_is_refused(): void
    {
        $this->month->update(['is_active' => false]);

        $this->expectException(RuleViolation::class);
        $this->subscriptions->grant($this->learner, $this->month, $this->admin);
    }

    public function test_revoking_without_a_subscription_is_refused(): void
    {
        $this->expectException(RuleViolation::class);
        $this->subscriptions->revoke($this->learner, $this->admin);
    }

    public function test_login_records_the_time(): void
    {
        Notification::fake();
        $this->freezeSecond();
        $this->postJson('/api/v1/auth/otp', ['phone' => '09121234567'])->assertOk();
        $code = null;
        Notification::assertSentOnDemand(OtpCodeNotification::class, function ($n) use (&$code) {
            $code = $n->code;

            return true;
        });

        $this->postJson('/api/v1/auth/otp/verify', ['phone' => '09121234567', 'code' => $code, 'device_name' => 'test'])->assertOk();

        $this->assertEquals(now(), User::where('phone', '09121234567')->sole()->last_login_at);
    }

    public function test_overview_adds_progress_and_access_figures(): void
    {
        $this->subscriptions->grant($this->learner, $this->month, $this->admin);
        DB::table('activity_days')->insert(['user_id' => $this->learner->id, 'day' => '2026-12-01', 'reviews' => 3]);

        $row = LearnerOverview::apply(User::query()->select('users.*'))->whereKey($this->learner->id)->sole();

        $this->assertSame(0, (int) $row->{LearnerOverview::COMPLETED_LESSONS});
        $this->assertSame('2026-12-01', $row->{LearnerOverview::LAST_ACTIVE_DAY});
        $this->assertNotNull($row->{LearnerOverview::ACCESS_ENDS_AT});
        $this->assertNull(LearnerOverview::apply(User::query()->select('users.*'))->whereKey($this->admin->id)->sole()->{LearnerOverview::ACCESS_ENDS_AT});
    }

    public function test_only_admins_manage_learners_and_plans(): void
    {
        $native = User::factory()->panelRole(PanelRole::Native)->create();

        $this->assertTrue($this->admin->can('viewAny', User::class));
        $this->assertTrue($this->admin->can('manageSubscription', $this->learner));
        $this->assertFalse($native->can('viewAny', User::class));
        $this->assertFalse($native->can('viewAny', Plan::class));
        $this->assertFalse($this->admin->can('delete', $this->month));
    }
}
