<?php

namespace Tests\Feature\Me;

use App\Models\Item;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

/** «کلمات من» (API.md §3.4). Fixture items: 101abc, 101abcx, 102xyz. */
class SavedItemsTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        Sanctum::actingAs($this->user = User::create(['phone' => '09121234567']));
    }

    private function savedIds(): array
    {
        return $this->getJson('/api/v1/me/state')->json('data.saved');
    }

    public function test_saving_and_removing_are_idempotent(): void
    {
        $this->putJson('/api/v1/me/saved/101abc')->assertNoContent();
        $this->putJson('/api/v1/me/saved/101abc')->assertNoContent();
        $this->putJson('/api/v1/me/saved/102xyz')->assertNoContent();
        $this->assertSame(['101abc', '102xyz'], $this->savedIds());
        $this->assertSame(2, DB::table('saved_items')->count());

        $this->deleteJson('/api/v1/me/saved/101abc')->assertNoContent();
        $this->deleteJson('/api/v1/me/saved/101abc')->assertNoContent(); // already gone: still 204
        $this->assertSame(['102xyz'], $this->savedIds());
    }

    public function test_an_unknown_item_is_404_in_the_api_error_shape(): void
    {
        $this->putJson('/api/v1/me/saved/nope123')->assertNotFound()->assertJsonStructure(['message', 'code']);
        $this->deleteJson('/api/v1/me/saved/nope123')->assertNotFound();
    }

    public function test_each_user_only_touches_their_own_list(): void
    {
        $other = User::create(['phone' => '09350000000']);
        DB::table('saved_items')->insert(['user_id' => $other->id, 'item_id' => Item::where('public_id', '101abc')->value('id'), 'created_at' => now()]);

        // The URL has no user id; even a forged one in the body is ignored.
        $this->deleteJson('/api/v1/me/saved/101abc', ['user_id' => $other->id])->assertNoContent();
        $this->putJson('/api/v1/me/saved/102xyz', ['user_id' => $other->id])->assertNoContent();

        $this->assertSame(1, DB::table('saved_items')->where('user_id', $other->id)->count());
        $this->assertSame(1, DB::table('saved_items')->where('user_id', $this->user->id)->count());
    }

    public function test_guests_must_sign_in(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->putJson('/api/v1/me/saved/101abc')->assertUnauthorized();
        $this->withHeader('Authorization', '')->deleteJson('/api/v1/me/saved/101abc')->assertUnauthorized();
        $this->assertSame(0, DB::table('saved_items')->count());
    }

    public function test_the_saved_count_shows_in_the_stats(): void
    {
        $this->putJson('/api/v1/me/saved/101abc');
        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.saved', 1);
    }
}
