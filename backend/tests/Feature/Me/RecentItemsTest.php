<?php

namespace Tests\Feature\Me;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

/** «اخیراً دیده شده» (API.md §3.4a). Fixture items: 101abc, 101abcx, 102xyz. */
class RecentItemsTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        CarbonImmutable::setTestNow('2026-12-04 09:00:00');
        Sanctum::actingAs($this->user = User::create(['phone' => '09121234567']));
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    private function recent(): array
    {
        return $this->getJson('/api/v1/me/state')->json('data.recent');
    }

    public function test_the_newest_word_comes_first_and_reopening_moves_it_up(): void
    {
        $this->putJson('/api/v1/me/recent/101abc')->assertNoContent();
        CarbonImmutable::setTestNow('2026-12-04 09:01:00');
        $this->putJson('/api/v1/me/recent/102xyz')->assertNoContent();
        $this->assertSame(['102xyz', '101abc'], $this->recent());

        CarbonImmutable::setTestNow('2026-12-04 09:02:00');
        $this->putJson('/api/v1/me/recent/101abc')->assertNoContent();
        $this->assertSame(['101abc', '102xyz'], $this->recent());
        $this->assertSame(2, DB::table('recent_items')->count());
    }

    public function test_only_the_last_words_are_kept(): void
    {
        config(['learning.recent_max' => 2]);
        foreach (['101abc', '101abcx', '102xyz'] as $i => $id) {
            CarbonImmutable::setTestNow("2026-12-04 09:0$i:00");
            $this->putJson("/api/v1/me/recent/$id")->assertNoContent();
        }
        $this->assertSame(['102xyz', '101abcx'], $this->recent());
    }

    public function test_an_unknown_item_is_404_and_lists_are_private(): void
    {
        $this->putJson('/api/v1/me/recent/nope123')->assertNotFound();

        $this->putJson('/api/v1/me/recent/101abc');
        Sanctum::actingAs(User::create(['phone' => '09350000000']));
        $this->assertSame([], $this->recent());
    }

    public function test_guests_must_sign_in(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->putJson('/api/v1/me/recent/101abc')->assertUnauthorized();
    }
}
