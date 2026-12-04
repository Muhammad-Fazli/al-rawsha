<?php

namespace Tests\Feature\Me;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

/** D-11: one-time merge of a device's local data. Fixture: lessons 1-1, 1-2; items 101abc, 101abcx, 102xyz. */
class LocalImportTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        Sanctum::actingAs($this->user = User::create(['phone' => '09121234567']));
    }

    private function payload(array $over = []): array
    {
        $now = now()->getTimestampMs();

        return array_replace_recursive([
            'import_id' => (string) Str::uuid(),
            'saved' => ['101abc', 'nope123'],
            'cards' => ['101abc' => ['b' => 3, 'd' => $now + 86400000, 'r' => 4], '102xyz' => ['b' => 1, 'd' => $now, 'r' => 1]],
            'progress' => ['last' => ['l' => 1, 'h' => 2, 's' => 3, 'at' => $now - 1000], 'done' => ['1-1'], 'visited' => ['1-1', '1-2', '9-9']],
            'quiz' => ['best' => ['1-1' => 85]],
            'activity' => [now('Asia/Tehran')->toDateString() => 7, '2026-01-01' => 2, 'yesterday' => 1],
            'prefs' => ['theme' => 'dark', 'showFa' => false, 'avatar' => '05-oud'],
        ], $over);
    }

    public function test_local_data_is_merged_and_score_is_rebuilt(): void
    {
        $res = $this->postJson('/api/v1/me/import', $this->payload())->assertOk()
            ->assertJsonPath('data.summary', [
                'saved' => 1, 'cards' => 2, 'lessons_done' => 1, 'quiz' => 1, 'days' => 2, 'skipped' => 3,
                'score' => 10 + 5 + 10, // lesson 1-1, learned word 101abc, passed quiz 1-1
            ]);

        $res->assertJsonPath('data.state.saved', ['101abc'])
            ->assertJsonPath('data.state.cards.101abc.b', 3)
            ->assertJsonPath('data.state.progress.last.key', '1-2')
            ->assertJsonPath('data.state.progress.last.s', 3)
            ->assertJsonPath('data.state.progress.done', ['1-1'])
            ->assertJsonPath('data.state.quiz.best', ['1-1' => 85])
            ->assertJsonPath('data.user.avatar', '05-oud')
            ->assertJsonPath('data.user.settings', ['theme' => 'dark', 'showFa' => false]);

        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.score', 25)
            ->assertJsonPath('data.stats.learned', 1)
            ->assertJsonPath('data.stats.due', 1)
            ->assertJsonPath('data.stats.streak', 1)
            ->assertJsonPath('data.stats.lessons_done', 1);
    }

    public function test_the_same_import_twice_changes_nothing(): void
    {
        $payload = $this->payload();
        $first = $this->postJson('/api/v1/me/import', $payload)->json('data.summary');

        $this->postJson('/api/v1/me/import', $payload)->assertOk()->assertJsonPath('data.summary', $first);

        $this->assertDatabaseCount('quiz_results', 1);
        $this->assertDatabaseCount('score_events', 3);
        $this->assertDatabaseCount('local_imports', 1);
    }

    public function test_a_second_device_merges_by_the_d11_rules(): void
    {
        $this->postJson('/api/v1/me/import', $this->payload());
        $now = now()->getTimestampMs();

        $this->postJson('/api/v1/me/import', [
            'import_id' => (string) Str::uuid(),
            'saved' => ['102xyz'],
            // fewer reviews ⇒ the server card stays; more reviews ⇒ this device wins
            'cards' => ['101abc' => ['b' => 5, 'd' => $now, 'r' => 2], '102xyz' => ['b' => 4, 'd' => $now, 'r' => 9]],
            'progress' => ['last' => ['l' => 1, 'h' => 1, 's' => 0, 'at' => $now - 999999999], 'done' => ['1-2']],
            'prefs' => ['theme' => 'light', 'avatar' => 'arch'], // not the first import: ignored
        ])->assertOk()
            ->assertJsonPath('data.state.saved', ['101abc', '102xyz'])
            ->assertJsonPath('data.state.cards.101abc', fn ($c) => $c['b'] === 3 && $c['r'] === 4)
            ->assertJsonPath('data.state.cards.102xyz', fn ($c) => $c['b'] === 4 && $c['r'] === 9)
            ->assertJsonPath('data.state.progress.last.key', '1-2') // older "last" loses
            ->assertJsonPath('data.state.progress.done', ['1-1', '1-2'])
            ->assertJsonPath('data.user.avatar', '05-oud')
            ->assertJsonPath('data.user.settings.theme', 'dark')
            ->assertJsonPath('data.summary.score', 10 + 10 + 5 + 5 + 10);
    }

    public function test_active_days_keep_the_higher_count_and_ignore_bad_dates(): void
    {
        DB::table('activity_days')->insert(['user_id' => $this->user->id, 'day' => '2026-01-01', 'reviews' => 9]);

        $this->postJson('/api/v1/me/import', $this->payload(['activity' => ['2999-01-01' => 1]]))->assertOk();

        $this->assertSame(9, (int) DB::table('activity_days')->where('day', '2026-01-01')->value('reviews'));
        $this->assertDatabaseMissing('activity_days', ['day' => '2999-01-01']);
    }

    public function test_another_users_data_is_never_touched(): void
    {
        $other = User::create(['phone' => '09350000000']);
        DB::table('saved_items')->insert(['user_id' => $other->id, 'item_id' => DB::table('items')->value('id'), 'created_at' => now()]);

        $this->postJson('/api/v1/me/import', $this->payload(['user_id' => $other->id]))->assertOk();

        $this->assertSame(1, DB::table('saved_items')->where('user_id', $other->id)->count());
        $this->assertSame(0, DB::table('score_events')->where('user_id', $other->id)->count());
    }

    public function test_the_import_needs_a_uuid_and_a_signed_in_user(): void
    {
        $this->postJson('/api/v1/me/import', ['import_id' => 'abc'])->assertStatus(422)->assertJsonValidationErrors('import_id');

        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->postJson('/api/v1/me/import', $this->payload())->assertStatus(401);
    }
}
