<?php

namespace Tests\Feature\Telegram;

use App\Enums\SourceAccess;
use App\Enums\SourceKind;
use App\Models\TgSource;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TgSourceTest extends TestCase
{
    use RefreshDatabase;

    public function test_registers_an_inactive_source(): void
    {
        $this->artisan('tg:source-add', ['title' => 'قناة أ', '--kind' => 'channel', '--access' => 'export', '--peer' => '123', '--basis' => 'owner agreed'])
            ->assertSuccessful();

        $s = TgSource::firstOrFail();
        $this->assertSame(SourceKind::Channel, $s->kind);
        $this->assertSame(SourceAccess::Export, $s->access);
        $this->assertFalse($s->is_active);
        $this->assertSame(123, $s->tg_peer_id);
    }

    public function test_permission_basis_is_required(): void
    {
        $this->artisan('tg:source-add', ['title' => 'x'])->assertFailed();
        $this->assertSame(0, TgSource::count());
    }

    public function test_rejects_bad_enum_and_duplicate_peer(): void
    {
        $this->artisan('tg:source-add', ['title' => 'x', '--kind' => 'nope', '--basis' => 'b'])->assertFailed();

        $args = ['title' => 'x', '--peer' => '5', '--basis' => 'b'];
        $this->artisan('tg:source-add', $args)->assertSuccessful();
        $this->artisan('tg:source-add', $args)->assertFailed();
        $this->assertSame(1, TgSource::count());
    }
}
