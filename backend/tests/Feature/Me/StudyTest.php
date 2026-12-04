<?php

namespace Tests\Feature\Me;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

/** Leitner and rounds (API.md §3.5). Fixture: lesson 1-1 (all free), 1-2 (words only); items 101abc, 101abcx, 102xyz. */
class StudyTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        CarbonImmutable::setTestNow('2026-12-04 09:30:00');
        Sanctum::actingAs($this->user = User::create(['phone' => '09121234567']));
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    private function review(string $item, string $grade, array $over = []): TestResponse
    {
        return $this->postJson('/api/v1/me/reviews', array_replace_recursive([
            'client_event_id' => (string) Str::uuid(),
            'item' => $item,
            'grade' => $grade,
            'at' => now()->toIso8601ZuluString(),
            'round' => ['uuid' => $over['round_uuid'] ?? '11111111-1111-4111-8111-111111111111', 'deck' => 'due'],
        ], array_diff_key($over, ['round_uuid' => 1])));
    }

    public function test_cards_can_be_added_once_and_removed(): void
    {
        $this->postJson('/api/v1/me/cards', ['items' => ['101abc', '102xyz', 'nope123']])->assertOk()->assertJsonPath('data.added', 2);
        $this->postJson('/api/v1/me/cards', ['items' => ['101abc', '101abcx']])->assertJsonPath('data.added', 1);

        $this->getJson('/api/v1/me/state')
            ->assertJsonPath('data.cards.101abc', ['b' => 1, 'd' => '2026-12-04T09:30:00Z', 'r' => 0]);

        $this->deleteJson('/api/v1/me/cards/101abc')->assertNoContent();
        $this->deleteJson('/api/v1/me/cards/101abc')->assertNoContent();
        $this->assertSame(2, DB::table('srs_cards')->count());
    }

    public function test_the_app_leitner_rule_is_applied_and_learning_pays_once(): void
    {
        $this->review('101abc', 'know')->assertOk()->assertJsonPath('data.card', ['b' => 1, 'd' => '2026-12-04T09:40:00Z', 'r' => 1]);
        $this->review('101abc', 'know')->assertJsonPath('data.card.d', '2026-12-05T09:30:00Z'); // box 2: 1 day
        $this->review('101abc', 'know')->assertJsonPath('data.card.b', 3)
            ->assertJsonPath('data.learned', true)->assertJsonPath('data.points', 5)
            ->assertJsonPath('data.card.d', '2026-12-07T09:30:00Z'); // box 3: 3 days
        $this->review('101abc', 'review')->assertJsonPath('data.card.b', 3)->assertJsonPath('data.points', 0);

        // Forgotten and learned again: no second award.
        $this->review('101abc', 'hard')->assertJsonPath('data.card', ['b' => 1, 'd' => '2026-12-04T09:40:00Z', 'r' => 5]);
        $this->review('101abc', 'know');
        $this->review('101abc', 'know')->assertJsonPath('data.card.b', 3)->assertJsonPath('data.learned', false);

        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.score', 5)
            ->assertJsonPath('data.stats.learned', 1)
            ->assertJsonPath('data.stats.streak', 1);
        $this->assertSame(7, (int) DB::table('activity_days')->value('reviews'));
    }

    public function test_a_resent_review_changes_nothing_and_answers_the_same(): void
    {
        $id = (string) Str::uuid();
        $this->review('101abc', 'know', ['client_event_id' => $id]);
        $this->review('101abc', 'know', ['client_event_id' => $id]);
        $first = $this->review('101abc', 'know')->json('data'); // box 2
        $this->review('101abc', 'know', ['client_event_id' => $id])->assertJsonPath('data.points', 0);

        $this->assertSame(2, $first['card']['b']);
        $this->assertSame(2, DB::table('srs_reviews')->count());
        $this->assertSame(2, (int) DB::table('study_rounds')->value('reviews_count'));
    }

    public function test_an_offline_review_uses_its_own_time_within_seven_days(): void
    {
        $this->review('101abc', 'know', ['at' => '2026-12-01T20:00:00Z'])
            ->assertJsonPath('data.card.d', '2026-12-01T20:10:00Z');
        $this->assertSame('2026-12-01', DB::table('activity_days')->value('day')); // 23:30 in Tehran, still Dec 1

        $this->review('101abc', 'know', ['at' => '2026-11-26T09:00:00Z'])->assertStatus(422)
            ->assertJsonPath('errors.at.0', 'این ارزیابی بیش از ۷ روز پیش انجام شده و دیگر ثبت نمی‌شود.');

        $this->review('102xyz', 'know', ['at' => '2027-01-01T00:00:00Z'])->assertJsonPath('data.card.d', '2026-12-04T09:40:00Z');
    }

    public function test_only_the_lesson_deck_follows_the_step_lock(): void
    {
        $this->review('102xyz', 'know', ['round' => ['deck' => 'lesson', 'lesson' => '1-2']])
            ->assertForbidden()->assertJsonPath('code', 'subscription_required');
        $this->review('101abc', 'know', ['round_uuid' => (string) Str::uuid(), 'round' => ['deck' => 'lesson', 'lesson' => '1-1']])->assertOk();
        // The same words in a level deck or the due deck are free for a signed-in user (D-35).
        $this->review('102xyz', 'know', ['round_uuid' => (string) Str::uuid(), 'round' => ['deck' => 'level', 'level' => 1]])->assertOk();
        $this->review('102xyz', 'know', ['round_uuid' => (string) Str::uuid(), 'round' => ['deck' => 'lesson', 'lesson' => '9-9']])->assertStatus(422);
    }

    public function test_a_round_pays_once_and_only_after_a_review(): void
    {
        $uuid = (string) Str::uuid();
        $this->postJson("/api/v1/me/rounds/$uuid/finish")->assertStatus(422);

        $this->review('101abc', 'know', ['round_uuid' => $uuid, 'round' => ['deck' => 'saved']]);
        $this->postJson("/api/v1/me/rounds/$uuid/finish")->assertOk()
            ->assertJsonPath('data', ['points' => 10, 'capped' => false, 'today' => ['review_rounds' => 0, 'practice_rounds' => 1]]);
        $this->postJson("/api/v1/me/rounds/$uuid/finish")->assertJsonPath('data.points', 10);

        $due = (string) Str::uuid();
        $this->review('102xyz', 'know', ['round_uuid' => $due]);
        $this->postJson("/api/v1/me/rounds/$due/finish")->assertJsonPath('data.points', 5)->assertJsonPath('data.today.review_rounds', 1);

        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.score', 15);
    }

    public function test_the_daily_cap_of_five_practice_rounds(): void
    {
        foreach (range(1, 6) as $n) {
            $uuid = (string) Str::uuid();
            $this->review('101abcx', 'review', ['round_uuid' => $uuid, 'round' => ['deck' => 'level', 'level' => 1]]);
            $res = $this->postJson("/api/v1/me/rounds/$uuid/finish");
        }
        $res->assertJsonPath('data.points', 0)->assertJsonPath('data.capped', true)->assertJsonPath('data.today.practice_rounds', 5);

        // A new Tehran day opens the cap again (Tehran midnight = 20:30 UTC).
        CarbonImmutable::setTestNow('2026-12-04 20:31:00');
        $uuid = (string) Str::uuid();
        $this->review('101abcx', 'review', ['round_uuid' => $uuid, 'round' => ['deck' => 'level', 'level' => 1]]);
        $this->postJson("/api/v1/me/rounds/$uuid/finish")->assertJsonPath('data.points', 10);
    }

    public function test_users_only_touch_their_own_cards_and_rounds(): void
    {
        $other = User::create(['phone' => '09350000000']);
        $uuid = (string) Str::uuid();
        Sanctum::actingAs($other);
        $this->postJson('/api/v1/me/cards', ['items' => ['101abc']]);
        $this->review('101abc', 'know', ['round_uuid' => $uuid]);

        Sanctum::actingAs($this->user);
        $this->deleteJson('/api/v1/me/cards/101abc')->assertNoContent();
        $this->postJson("/api/v1/me/rounds/$uuid/finish")->assertStatus(422); // someone else's round
        $this->assertSame(1, DB::table('srs_cards')->where('user_id', $other->id)->count());
    }

    public function test_guests_must_sign_in(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->postJson('/api/v1/me/cards', ['items' => ['101abc']])->assertUnauthorized();
        $this->withHeader('Authorization', '')->postJson('/api/v1/me/reviews', [])->assertUnauthorized();
    }
}
