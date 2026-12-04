<?php

namespace Tests\Feature\Me;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\Feature\Content\BuildsContentFixture;
use Tests\TestCase;

/** Lesson progress (API.md §3.6). Fixture: lesson 1-1 is fully free, 1-2 only its word list. */
class LessonProgressTest extends TestCase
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

    public function test_opening_a_lesson_keeps_the_section_and_marks_the_day(): void
    {
        $this->postJson('/api/v1/me/lessons/1-1/open', ['section' => 3])->assertNoContent();
        CarbonImmutable::setTestNow('2026-12-04 09:40:00');
        $this->postJson('/api/v1/me/lessons/1-1/open', ['section' => 5])->assertNoContent();

        $this->getJson('/api/v1/me/state')
            ->assertJsonPath('data.progress.last', ['key' => '1-1', 's' => 5, 'at' => '2026-12-04T09:40:00Z'])
            ->assertJsonPath('data.progress.visited', ['1-1'])
            ->assertJsonPath('data.progress.done', [])
            ->assertJsonPath('data.activity.2026-12-04', 0);
        $this->assertSame(1, DB::table('lesson_progress')->count());

        $this->postJson('/api/v1/me/lessons/1-1/open', [])->assertStatus(422);
        $this->postJson('/api/v1/me/lessons/9-9/open', ['section' => 0])->assertNotFound();
    }

    public function test_completing_pays_once_and_undoing_keeps_the_points(): void
    {
        $this->postJson('/api/v1/me/lessons/1-1/complete')->assertOk()->assertJsonPath('data.points', 10);
        CarbonImmutable::setTestNow('2026-12-05 08:00:00');
        $this->postJson('/api/v1/me/lessons/1-1/complete')->assertJsonPath('data.points', 0);
        $this->assertSame('2026-12-04 09:30:00', DB::table('lesson_progress')->value('completed_at')); // first time stays

        $this->deleteJson('/api/v1/me/lessons/1-1/complete')->assertNoContent();
        $this->getJson('/api/v1/me/state')->assertJsonPath('data.progress.done', [])->assertJsonPath('data.progress.visited', ['1-1']);

        $this->postJson('/api/v1/me/lessons/1-1/complete')->assertJsonPath('data.points', 0);
        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.score', 10)->assertJsonPath('data.stats.lessons_done', 1);
    }

    public function test_a_locked_lesson_step_is_refused(): void
    {
        $this->postJson('/api/v1/me/lessons/1-2/open', ['section' => 0])->assertForbidden()->assertJsonPath('code', 'subscription_required');
        $this->postJson('/api/v1/me/lessons/1-2/complete')->assertForbidden();
        $this->assertSame(0, DB::table('lesson_progress')->count());
    }

    public function test_guests_must_sign_in(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->postJson('/api/v1/me/lessons/1-1/open', ['section' => 0])->assertUnauthorized();
        $this->withHeader('Authorization', '')->postJson('/api/v1/me/lessons/1-1/complete')->assertUnauthorized();
    }
}
