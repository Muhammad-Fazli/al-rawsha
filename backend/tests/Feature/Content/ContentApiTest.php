<?php

namespace Tests\Feature\Content;

use App\Enums\ContentStatus;
use App\Models\Item;
use App\Models\Level;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ContentApiTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
    }

    public function test_catalog_lists_levels_lessons_sections_and_topics_with_an_etag(): void
    {
        $res = $this->getJson('/api/v1/catalog')->assertOk()
            ->assertJsonPath('data.levels.0.title', 'مبتدی')
            ->assertJsonPath('data.levels.0.lessons.1.key', '1-2')
            ->assertJsonPath('data.levels.0.lessons.0.counts', ['word' => 1, 'idiom' => 1, 'sentence' => 0, 'verb' => 0])
            ->assertJsonPath('data.levels.0.lessons.0.sections.1', ['position' => 1, 'type' => 'grammar', 'title' => 'نکته', 'grammar_cat' => 4])
            ->assertJsonPath('data.levels.0.lessons.1.free_steps', ['words'])
            ->assertJsonPath('data.topics', [['slug' => 't1', 'title' => 'احوال‌پرسی', 'icon' => 'hand', 'subtopics' => null]])
            ->assertJsonMissingPath('data.levels.0.lessons.0.sections.0.body');

        $this->getJson('/api/v1/catalog', ['If-None-Match' => $res->headers->get('ETag')])->assertStatus(304);
    }

    public function test_items_come_in_the_frontend_compact_shape(): void
    {
        $this->getJson('/api/v1/items')->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0', ['id' => '101abc', 'a' => 'مرحبا', 'm' => 'سلام', 's' => 'word', 'l' => 1, 'h' => 1, 'o' => 1, 'e' => ['مرحبا يا صديقي'], 'ef' => ['سلام دوست من'], 'pl' => 'مراحب', 'tp' => 't1', 'r' => 'حرف'])
            ->assertJsonPath('data.2.p', 'ع (به/روی)')
            ->assertJsonPath('data.1.e', []);
    }

    public function test_words_without_a_lesson_are_listed_with_their_level_and_no_h(): void
    {
        $level = Level::where('number', 1)->first();
        $loose = Item::forceCreate(['public_id' => '103new', 'level_id' => $level->id, 'kind' => 'word', 'arabic' => 'شكرا', 'meaning' => 'ممنون', 'rank' => 99, 'position' => 1, 'status' => ContentStatus::Published]);

        $row = collect($this->getJson('/api/v1/items')->assertOk()->assertJsonCount(4, 'data')->json('data'))->firstWhere('id', '103new');
        $this->assertSame(['id' => '103new', 'a' => 'شكرا', 'm' => 'ممنون', 's' => 'word', 'l' => 1, 'o' => 1, 'e' => []], $row);

        Item::whereKey($loose->id)->update(['status' => ContentStatus::Hidden]);
        $this->getJson('/api/v1/items')->assertJsonCount(3, 'data');

        Item::whereKey($loose->id)->update(['status' => ContentStatus::Published]);
        Level::whereKey($level->id)->update(['status' => ContentStatus::Hidden]);
        $this->getJson('/api/v1/items')->assertJsonCount(0, 'data');
    }

    public function test_a_hidden_topic_is_not_named_by_its_words(): void
    {
        Topic::query()->update(['status' => ContentStatus::Hidden]);

        $this->getJson('/api/v1/items')->assertJsonMissingPath('data.0.tp');
        $this->getJson('/api/v1/catalog')->assertJsonPath('data.topics', []);
    }

    public function test_guest_sees_lesson_one_free_and_later_lessons_locked_except_words(): void
    {
        $this->getJson('/api/v1/lessons/1-1')->assertOk()
            ->assertJsonPath('data.steps.0', ['step' => 'words', 'access' => 'free'])
            ->assertJsonPath('data.steps.6', ['step' => 'quiz', 'access' => 'free'])
            ->assertJsonPath('data.steps.4', ['step' => 'verbs', 'access' => 'hidden']); // no verbs in 1-1

        $this->getJson('/api/v1/lessons/1-2')->assertOk()
            ->assertJsonPath('data.steps.0.access', 'free')
            ->assertJsonPath('data.steps.1', ['step' => 'lesson', 'access' => 'locked', 'reason' => 'login_required'])
            ->assertJsonPath('data.steps.4.access', 'locked');
    }

    public function test_signed_in_user_without_subscription_gets_subscription_required(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/v1/lessons/1-2')->assertJsonPath('data.steps.1.reason', 'subscription_required');
        $this->getJson('/api/v1/lessons/1-2/sections')->assertStatus(403)
            ->assertExactJson(['message' => 'برای این بخش اشتراک لازم است.', 'code' => 'subscription_required']);
    }

    public function test_subscribed_user_can_open_paid_steps(): void
    {
        Sanctum::actingAs(new class extends User
        {
            public function hasActiveSubscription(): bool
            {
                return true;
            }
        });

        $this->getJson('/api/v1/lessons/1-2')->assertJsonPath('data.steps.1', ['step' => 'lesson', 'access' => 'subscribed']);
        $this->getJson('/api/v1/lessons/1-2/sections')->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_lesson_notes_follow_the_step_rule_for_guests(): void
    {
        $this->getJson('/api/v1/lessons/1-1/sections')->assertOk()
            ->assertJsonPath('data.0.body.lines.0.ar', 'مرحبا')
            ->assertJsonPath('data.2.body', ['ar' => 'نص', 'fa' => 'متن']);

        $this->getJson('/api/v1/lessons/1-2/sections')->assertStatus(401)->assertJsonPath('code', 'unauthenticated');
    }

    public function test_only_configured_frontend_origins_get_cors_access(): void
    {
        config(['cors.allowed_origins' => ['http://localhost:5173']]);

        $this->getJson('/api/v1/items', ['Origin' => 'http://localhost:5173'])
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
        // Other sites never get their own origin echoed back, so the browser blocks them.
        $other = $this->getJson('/api/v1/items', ['Origin' => 'https://other.example']);
        $this->assertNotSame('https://other.example', $other->headers->get('Access-Control-Allow-Origin'));
        $this->assertNotSame('*', $other->headers->get('Access-Control-Allow-Origin'));
    }

    public function test_unknown_or_malformed_lessons_are_not_found(): void
    {
        $this->getJson('/api/v1/lessons/9-9')->assertNotFound()->assertJsonPath('code', 'not_found');
        $this->getJson('/api/v1/lessons/abc/sections')->assertNotFound()->assertJsonPath('code', 'not_found');
    }
}
