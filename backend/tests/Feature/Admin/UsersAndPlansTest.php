<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Exceptions\RuleViolation;
use App\Filament\Resources\Plans\Pages\CreatePlan;
use App\Filament\Resources\Plans\Pages\EditPlan;
use App\Filament\Resources\Plans\Pages\ListPlans;
use App\Filament\Resources\Plans\PlanResource;
use App\Filament\Resources\Users\Pages\ListUsers;
use App\Filament\Resources\Users\Pages\ViewUser;
use App\Filament\Resources\Users\RelationManagers\SubscriptionsRelationManager;
use App\Filament\Resources\Users\UserResource;
use App\Models\Plan;
use App\Models\User;
use App\Services\SubscriptionService;
use App\Support\Shamsi;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class UsersAndPlansTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $learner;

    private Plan $month;

    protected function setUp(): void
    {
        parent::setUp();
        Filament::setCurrentPanel('admin');
        $this->admin = User::factory()->panelRole(PanelRole::Admin)->create();
        $this->learner = User::factory()->create(['first_name' => 'سارا', 'last_name' => 'محمدی', 'phone' => '09121234567']);
        $this->month = Plan::create(['name' => 'یک‌ماهه', 'duration_days' => 30, 'price_toman' => 300000]);
    }

    private function subscribe(User $user): void
    {
        app(SubscriptionService::class)->grant($user, $this->month, $this->admin);
    }

    public function test_admin_sees_learners_but_not_panel_accounts(): void
    {
        $native = User::factory()->panelRole(PanelRole::Native)->create(['first_name' => 'ناتیو', 'last_name' => 'پنل']);

        Livewire::actingAs($this->admin)->test(ListUsers::class)
            ->assertSuccessful()
            ->assertCanSeeTableRecords([$this->learner])
            ->assertCanNotSeeTableRecords([$native, $this->admin])
            ->assertSee('سارا محمدی')
            ->assertSee(Shamsi::format($this->learner->created_at));
    }

    public function test_admin_opens_a_learner_and_the_plans(): void
    {
        $this->actingAs($this->admin)
            ->get(UserResource::getUrl('view', ['record' => $this->learner]))
            ->assertOk()
            ->assertSee('09121234567');

        Livewire::actingAs($this->admin)->test(ListPlans::class)->assertSuccessful()->assertCanSeeTableRecords([$this->month]);
        $this->actingAs($this->admin)->get(PlanResource::getUrl('edit', ['record' => $this->month]))->assertOk();
    }

    public function test_a_panel_account_has_no_learner_page(): void
    {
        $this->actingAs($this->admin)->get(UserResource::getUrl('view', ['record' => $this->admin]))->assertNotFound();
    }

    public function test_native_is_refused(): void
    {
        $native = User::factory()->panelRole(PanelRole::Native)->create();

        $this->actingAs($native)->get(UserResource::getUrl('index'))->assertForbidden();
        $this->actingAs($native)->get(UserResource::getUrl('view', ['record' => $this->learner]))->assertForbidden();
        $this->actingAs($native)->get(PlanResource::getUrl('index'))->assertForbidden();
        $this->actingAs($native)->get(PlanResource::getUrl('create'))->assertForbidden();
    }

    public function test_plans_are_created_and_edited_with_validation(): void
    {
        Livewire::actingAs($this->admin)->test(CreatePlan::class)
            ->fillForm(['name' => '', 'duration_days' => 5000, 'price_toman' => -1])
            ->call('create')
            ->assertHasFormErrors(['name' => 'required', 'duration_days' => 'max', 'price_toman' => 'min']);

        Livewire::actingAs($this->admin)->test(CreatePlan::class)
            ->fillForm(['name' => 'سه‌ماهه', 'duration_days' => 90, 'price_toman' => null])
            ->call('create')
            ->assertHasNoFormErrors();
        $this->assertDatabaseHas('plans', ['name' => 'سه‌ماهه', 'duration_days' => 90, 'price_toman' => null, 'is_active' => true]);

        Livewire::actingAs($this->admin)->test(EditPlan::class, ['record' => $this->month->getKey()])
            ->fillForm(['is_active' => false])
            ->call('save')
            ->assertHasNoFormErrors();
        $this->assertFalse($this->month->fresh()->is_active);
    }

    public function test_granting_from_the_view_page_starts_a_subscription(): void
    {
        Livewire::actingAs($this->admin)->test(ViewUser::class, ['record' => $this->learner->getKey()])
            ->assertActionHidden('revokeSubscription')
            ->callAction('grantSubscription', ['plan_id' => $this->month->id, 'note' => 'هدیه'])
            ->assertNotified('اشتراک اعطا شد.')
            ->assertDispatched(SubscriptionsRelationManager::CHANGED_EVENT);

        $this->assertTrue($this->learner->hasActiveSubscription());
        $this->assertDatabaseHas('subscriptions', ['user_id' => $this->learner->id, 'granted_by' => $this->admin->id, 'note' => 'هدیه']);
    }

    public function test_inactive_plans_are_not_offered(): void
    {
        $retired = Plan::create(['name' => 'قدیمی', 'duration_days' => 10, 'is_active' => false]);

        Livewire::actingAs($this->admin)->test(ViewUser::class, ['record' => $this->learner->getKey()])
            ->callAction('grantSubscription', ['plan_id' => $retired->id])
            ->assertHasActionErrors(['plan_id']);

        $this->assertFalse($this->learner->hasActiveSubscription());
    }

    public function test_a_refused_grant_shows_a_danger_notification_and_creates_nothing(): void
    {
        // The plan goes inactive between opening the modal and submitting it.
        $this->mock(SubscriptionService::class)
            ->shouldReceive('grant')->once()->andThrow(new RuleViolation('این پلن غیرفعال است و قابل اعطا نیست.'));

        Livewire::actingAs($this->admin)->test(ViewUser::class, ['record' => $this->learner->getKey()])
            ->callAction('grantSubscription', ['plan_id' => $this->month->id])
            ->assertNotified('این پلن غیرفعال است و قابل اعطا نیست.');

        $this->assertDatabaseCount('subscriptions', 0);
    }

    public function test_revoking_ends_access(): void
    {
        $this->subscribe($this->learner);

        Livewire::actingAs($this->admin)->test(ViewUser::class, ['record' => $this->learner->getKey()])
            ->assertActionVisible('revokeSubscription')
            ->callAction('revokeSubscription', ['note' => 'اشتباه'])
            ->assertNotified('اشتراک لغو شد.');

        $this->assertFalse($this->learner->hasActiveSubscription());
        $this->assertDatabaseHas('subscriptions', ['user_id' => $this->learner->id, 'revoked_by' => $this->admin->id]);
    }

    public function test_history_shows_each_period_with_its_status(): void
    {
        $this->subscribe($this->learner);
        $this->subscribe($this->learner);

        Livewire::actingAs($this->admin)->test(SubscriptionsRelationManager::class, [
            'ownerRecord' => $this->learner,
            'pageClass' => ViewUser::class,
        ])
            ->assertCanSeeTableRecords($this->learner->subscriptions)
            ->assertSee('فعال')
            ->assertSee('در صف');
    }

    public function test_export_downloads_a_csv_with_bom_and_the_learners(): void
    {
        $other = User::factory()->create(['phone' => '09350000000']);

        $component = Livewire::actingAs($this->admin)->test(ListUsers::class)
            ->callAction('export')
            ->assertFileDownloaded('learners-'.Shamsi::format(now(), 'yyyy-MM-dd').'.csv');

        $csv = base64_decode(data_get($component->effects, 'download.content'));
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $this->assertStringContainsString('09121234567', $csv);
        $this->assertStringContainsString($other->phone, $csv);
        $this->assertStringNotContainsString($this->admin->email, $csv);
    }

    public function test_export_follows_the_table_filters(): void
    {
        $other = User::factory()->create(['phone' => '09350000000']);
        $this->subscribe($this->learner);

        $component = Livewire::actingAs($this->admin)->test(ListUsers::class)
            ->filterTable('subscribed', true)
            ->callAction('export');

        $csv = base64_decode(data_get($component->effects, 'download.content'));
        $this->assertStringContainsString('09121234567', $csv);
        $this->assertStringNotContainsString($other->phone, $csv);
    }

    public function test_filtering_by_subscription_lists_only_subscribed_learners(): void
    {
        $other = User::factory()->create();
        $this->subscribe($this->learner);

        Livewire::actingAs($this->admin)->test(ListUsers::class)
            ->filterTable('subscribed', true)
            ->assertCanSeeTableRecords([$this->learner])
            ->assertCanNotSeeTableRecords([$other])
            ->filterTable('subscribed', false)
            ->assertCanSeeTableRecords([$other])
            ->assertCanNotSeeTableRecords([$this->learner]);
    }

    public function test_a_learner_can_be_found_by_phone(): void
    {
        $other = User::factory()->create(['phone' => '09350000000']);

        Livewire::actingAs($this->admin)->test(ListUsers::class)
            ->searchTable('0912123')
            ->assertCanSeeTableRecords([$this->learner])
            ->assertCanNotSeeTableRecords([$other]);
    }
}
