<?php

namespace Tests\Feature\Admin;

use App\Enums\PanelRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PanelAccessTest extends TestCase
{
    use RefreshDatabase;

    private function panelUrl(string $path = ''): string
    {
        return '/'.config('admin.path').$path;
    }

    public function test_guest_is_sent_to_the_login_page(): void
    {
        $this->get($this->panelUrl())->assertRedirect($this->panelUrl('/login'));
    }

    public function test_login_page_is_persian_and_right_to_left(): void
    {
        $this->get($this->panelUrl('/login'))
            ->assertOk()
            ->assertSee('lang="fa"', false)
            ->assertSee('dir="rtl"', false)
            ->assertSee('css/admin/fonts.css', false);
    }

    public function test_learner_without_a_panel_role_is_refused(): void
    {
        $this->actingAs(User::factory()->create())
            ->get($this->panelUrl())
            ->assertForbidden();
    }

    #[DataProvider('panelRoles')]
    public function test_panel_roles_can_open_the_dashboard(PanelRole $role): void
    {
        $this->actingAs(User::factory()->panelRole($role)->create())
            ->get($this->panelUrl())
            ->assertOk();
    }

    public static function panelRoles(): array
    {
        return array_map(fn (PanelRole $role) => [$role], PanelRole::cases());
    }

    public function test_command_creates_a_panel_user_with_a_hashed_password(): void
    {
        $this->artisan('panel:user', ['email' => 'Native@Example.com', '--role' => 'native', '--name' => 'Rami'])
            ->expectsQuestion('Password', 'beirut12345')
            ->assertSuccessful();

        $user = User::where('email', 'native@example.com')->sole();
        $this->assertSame(PanelRole::Native, $user->panel_role);
        $this->assertTrue(Hash::check('beirut12345', $user->password));
    }

    public function test_command_rejects_an_unknown_role(): void
    {
        $this->artisan('panel:user', ['email' => 'a@example.com', '--role' => 'owner', '--name' => 'A'])
            ->assertFailed();

        $this->assertDatabaseMissing('users', ['email' => 'a@example.com']);
    }

    public function test_command_revokes_panel_access_but_keeps_the_account(): void
    {
        $user = User::factory()->panelRole(PanelRole::Admin)->create();

        $this->artisan('panel:user', ['email' => $user->email, '--revoke' => true])->assertSuccessful();

        $this->assertNull($user->fresh()->panel_role);
    }
}
