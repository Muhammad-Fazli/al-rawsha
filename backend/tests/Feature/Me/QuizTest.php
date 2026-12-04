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

/**
 * The lesson quiz (API.md §3.7). Lesson 1-1 (free) has 101abc مرحبا=سلام and 101abcx كيفك=حالت چطوره;
 * lesson 1-2 (quiz locked) has 102xyz.
 */
class QuizTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->importFixture();
        CarbonImmutable::setTestNow('2026-12-04 09:30:00');
        Sanctum::actingAs(User::create(['phone' => '09121234567']));
    }

    protected function tearDown(): void
    {
        CarbonImmutable::setTestNow();
        parent::tearDown();
    }

    private function quiz(array $answers, ?string $event = null, string $lesson = '1-1'): TestResponse
    {
        return $this->postJson('/api/v1/me/quizzes', [
            'client_event_id' => $event ?? (string) Str::uuid(),
            'lesson' => $lesson,
            'answers' => $answers,
        ]);
    }

    private function allRight(): array
    {
        return [
            ['item' => '101abc', 'dir' => 'ar_fa', 'choice' => ' سلام '],
            ['item' => '101abcx', 'dir' => 'fa_ar', 'choice' => 'کیفک'], // Persian ک/ی: the same word after normalising
        ];
    }

    public function test_the_server_grades_and_the_first_pass_pays_once(): void
    {
        $event = (string) Str::uuid();
        $this->quiz($this->allRight(), $event)->assertOk()->assertJsonPath('data', [
            'score' => 100, 'correct' => 2, 'total' => 2, 'passed' => true, 'best' => 100, 'points' => 10, 'wrong' => [],
        ]);

        // Resent (offline queue): same answer, nothing new.
        $this->quiz($this->allRight(), $event)->assertJsonPath('data.score', 100)->assertJsonPath('data.points', 0);
        $this->assertSame(1, DB::table('quiz_results')->count());

        // Passing again later pays nothing.
        $this->quiz($this->allRight())->assertJsonPath('data.passed', true)->assertJsonPath('data.points', 0);

        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.score', 10);
        $this->getJson('/api/v1/me/state')->assertJsonPath('data.quiz.best.1-1', 100)->assertJsonPath('data.activity.2026-12-04', 0);
    }

    public function test_a_wrong_answer_is_reported_and_below_seventy_fails(): void
    {
        $this->quiz([
            ['item' => '101abc', 'dir' => 'ar_fa', 'choice' => 'سلام'],
            ['item' => '101abcx', 'dir' => 'ar_fa', 'choice' => 'رفت'],
        ])->assertOk()->assertJsonPath('data.score', 50)->assertJsonPath('data.passed', false)
            ->assertJsonPath('data.points', 0)->assertJsonPath('data.wrong', ['101abcx']);

        $this->getJson('/api/v1/me')->assertJsonPath('data.stats.score', 0);
    }

    public function test_the_question_set_must_be_the_whole_lesson(): void
    {
        $this->quiz([['item' => '101abc', 'dir' => 'ar_fa', 'choice' => 'سلام']])->assertStatus(422)->assertJsonValidationErrors('answers');
        $this->quiz([
            ['item' => '101abc', 'dir' => 'ar_fa', 'choice' => 'سلام'],
            ['item' => '101abc', 'dir' => 'fa_ar', 'choice' => 'مرحبا'],
        ])->assertStatus(422);
        $this->quiz([
            ['item' => '101abc', 'dir' => 'ar_fa', 'choice' => 'سلام'],
            ['item' => '102xyz', 'dir' => 'ar_fa', 'choice' => 'رفت'],
        ])->assertStatus(422);
        $this->quiz($this->allRight(), lesson: '9-9')->assertStatus(422)->assertJsonValidationErrors('lesson');
        $this->quiz([['item' => '101abc', 'dir' => 'xx', 'choice' => 'سلام']])->assertStatus(422);
        $this->assertSame(0, DB::table('quiz_results')->count());
    }

    public function test_a_locked_quiz_is_refused(): void
    {
        $this->quiz([['item' => '102xyz', 'dir' => 'ar_fa', 'choice' => 'رفت']], lesson: '1-2')
            ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    }

    public function test_guests_must_sign_in(): void
    {
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', '')->postJson('/api/v1/me/quizzes', [])->assertUnauthorized();
    }
}
