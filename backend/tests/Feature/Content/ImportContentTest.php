<?php

namespace Tests\Feature\Content;

use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\Topic;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ImportContentTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    public function test_it_imports_the_course_with_frozen_ids_and_default_access(): void
    {
        $this->importFixture();

        $this->assertDatabaseCount('levels', 1);
        $this->assertDatabaseCount('lessons', 2);
        $this->assertDatabaseCount('lesson_sections', 4);
        $this->assertDatabaseCount('items', 3);
        $this->assertSame(['101abc', '101abcx', '102xyz'], Item::orderBy('rank')->pluck('public_id')->all());

        [$first, $second] = Lesson::orderBy('number')->get();
        $this->assertCount(7, $first->free_steps); // D-24: lesson 1 fully free
        $this->assertSame(['words'], $second->free_steps);

        $grammar = LessonSection::where('type', 'grammar')->first();
        $this->assertSame(['html' => '<p>نکته</p>'], $grammar->body);
        $this->assertSame(4, $grammar->grammar_cat);
        $this->assertSame([['ar' => 'مرحبا', 'fa' => 'سلام']], LessonSection::where('type', 'dialogue')->first()->body['lines']);

        $word = Item::where('public_id', '101abc')->first();
        $this->assertSame(['مرحبا يا صديقي'], $word->examples);
        $this->assertSame('مراحب', $word->plural);
        $this->assertNull(Item::where('public_id', '101abcx')->value('examples'));
        $this->assertSame([1, 2], Topic::first()->lessons->pluck('number')->all());
    }

    public function test_running_it_again_adds_nothing_and_keeps_admin_edits(): void
    {
        $this->importFixture();
        Lesson::where('number', 2)->update(['title' => 'ویرایش ادمین', 'free_steps' => json_encode(['words', 'quiz'])]);

        $this->importFixture();

        $this->assertDatabaseCount('items', 3);
        $this->assertDatabaseCount('lesson_sections', 4);
        $this->assertDatabaseCount('lesson_topic', 2);
        $this->assertDatabaseHas('lessons', ['number' => 2, 'title' => 'ویرایش ادمین']);
    }

    public function test_update_mode_refreshes_text_but_never_access_rules(): void
    {
        $this->importFixture();
        Lesson::where('number', 2)->update(['title' => 'قدیمی', 'free_steps' => json_encode(['words', 'quiz'])]);

        $this->importFixture(['--update' => true]);

        $lesson = Lesson::where('number', 2)->first();
        $this->assertSame('ضمیرها', $lesson->title);
        $this->assertSame(['words', 'quiz'], $lesson->free_steps);
        $this->assertDatabaseCount('items', 3);
    }

    public function test_update_mode_is_refused_outside_local_and_testing(): void
    {
        $this->app->detectEnvironment(fn () => 'production');

        $this->artisan('content:import', ['--path' => $this->makeFixture(), '--update' => true])->assertFailed();
        $this->assertDatabaseCount('lessons', 0);
    }

    public function test_the_real_frontend_data_imports_completely(): void
    {
        $this->artisan('content:import')->assertSuccessful();

        $this->assertSame(
            ['levels' => 3, 'lessons' => 30, 'lesson_sections' => 159, 'items' => 4253, 'topics' => 10],
            collect(['levels', 'lessons', 'lesson_sections', 'items', 'topics'])->mapWithKeys(fn ($t) => [$t => DB::table($t)->count()])->all(),
        );
        $this->assertSame(['words'], Lesson::where('number', 2)->first()->free_steps);
    }
}
