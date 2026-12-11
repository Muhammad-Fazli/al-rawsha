<?php

namespace Tests\Feature\Content;

use App\Enums\ContentStatus;
use App\Enums\RevisionAction;
use App\Models\ContentRevision;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Models\PhraseCategory;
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
        $this->assertSame(['101abc', '102xyz'], Topic::first()->items->pluck('public_id')->all());
        $this->assertSame(['سلام دوست من'], $word->example_translations);
        $this->assertNull(Item::where('public_id', '102xyz')->value('example_translations'));
    }

    public function test_running_it_again_adds_nothing_and_keeps_admin_edits(): void
    {
        $this->importFixture();
        Lesson::where('number', 2)->update(['title' => 'ویرایش ادمین', 'free_steps' => json_encode(['words', 'quiz'])]);

        $this->importFixture();

        $this->assertDatabaseCount('items', 3);
        $this->assertDatabaseCount('lesson_sections', 4);
        $this->assertSame(2, Item::whereNotNull('topic_id')->count());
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

    public function test_sync_mode_makes_the_course_match_a_rewrite_without_deleting(): void
    {
        $this->importFixture();
        $panelSection = LessonSection::where('position', 2)->first(); // changed in the panel: stays visible
        ContentRevision::forceCreate(['revisionable_type' => $panelSection->getMorphClass(), 'revisionable_id' => $panelSection->id, 'action' => RevisionAction::Updated]);

        // The rewrite: «كيفك» is gone, «راح» moves to lesson 1, lesson 1 keeps one section, the verb leaves topic t1.
        $items = json_decode(file_get_contents($this->fixtureDir.'/items.json'), true);
        $items[2]['h'] = 1;
        $this->writeFixture('items.json', [$items[0], $items[2]]);
        $bodies = json_decode(file_get_contents($this->fixtureDir.'/lessons/l1.json'), true);
        $bodies[0]['secs'] = [$bodies[0]['secs'][0]];
        $this->writeFixture('lessons/l1.json', $bodies);
        unset($items[2]['tp']);
        $this->writeFixture('items.json', [$items[0], $items[2]]);

        $this->importFixture(['--sync' => true]);

        $this->assertDatabaseCount('items', 3);
        $this->assertSame(ContentStatus::Hidden, Item::where('public_id', '101abcx')->first()->status);
        $this->assertSame(1, Item::where('public_id', '102xyz')->first()->lesson->number);
        $this->assertSame(ContentStatus::Published, Item::where('public_id', '102xyz')->first()->status);
        $lessonOne = LessonSection::where('position', 1)->whereHas('lesson', fn ($q) => $q->where('number', 1))->first();
        $this->assertSame(ContentStatus::Hidden, $lessonOne->status);
        $this->assertSame(ContentStatus::Published, $panelSection->fresh()->status);
        $this->assertSame(['101abc'], Topic::first()->items->pluck('public_id')->all());
    }

    public function test_sync_mode_hides_topics_and_phrase_groups_the_files_no_longer_list(): void
    {
        $this->importFixture();
        $this->writeFixture('topics.json', [
            ['slug' => 't1', 't' => 'احوال‌پرسی', 'icon' => 'hand'],
            ['slug' => 'food', 't' => 'غذا', 'icon' => 'coffee'],
        ]);
        $this->writeFixture('categories.json', ['phraseCats' => [['slug' => 'greet', 't' => 'احوال‌پرسی']], 'grammarCats' => ['ضمایر', 'زمان‌ها']]);

        $this->importFixture(['--sync' => true]);

        $this->assertSame(ContentStatus::Published, Topic::where('slug', 'food')->first()->status);
        $this->assertSame(ContentStatus::Hidden, PhraseCategory::where('slug', 'other')->first()->status);
        $this->assertSame(ContentStatus::Published, PhraseCategory::where('slug', 'greet')->first()->status);

        $this->writeFixture('topics.json', [['slug' => 't1', 't' => 'احوال‌پرسی', 'icon' => 'hand']]);
        $this->importFixture(['--sync' => true]);

        $this->assertSame(ContentStatus::Hidden, Topic::where('slug', 'food')->first()->status);
        $this->assertSame(ContentStatus::Published, Topic::where('slug', 't1')->first()->status);
    }

    public function test_words_without_a_lesson_belong_to_their_level_and_sync_moves_them(): void
    {
        $this->importFixture();
        $items = json_decode(file_get_contents($this->fixtureDir.'/items.json'), true);
        $items[] = ['id' => '103new', 'a' => 'شكرا', 'm' => 'ممنون', 's' => 'word', 'l' => 1, 'tp' => 't1'];
        $this->writeFixture('items.json', $items);

        $this->importFixture();

        $loose = Item::where('public_id', '103new')->first();
        $this->assertNull($loose->lesson_id);
        $this->assertSame(1, $loose->level->number);
        $this->assertSame('t1', $loose->topic->slug);
        $this->assertNull(Item::where('public_id', '101abc')->value('level_id')); // a lesson word has its lesson's level

        // The rewrite gives it a lesson and drops its topic.
        $items[3] = ['id' => '103new', 'a' => 'شكرا', 'm' => 'ممنون', 's' => 'word', 'l' => 1, 'h' => 2];
        $this->writeFixture('items.json', $items);
        $this->importFixture(['--sync' => true]);

        $loose->refresh();
        $this->assertSame(2, $loose->lesson->number);
        $this->assertNull($loose->level_id);
        $this->assertNull($loose->topic_id);
    }

    public function test_overwriting_modes_are_refused_together_and_outside_local(): void
    {
        $this->artisan('content:import', ['--path' => $this->makeFixture(), '--update' => true, '--sync' => true])->assertFailed();

        $this->app->detectEnvironment(fn () => 'production');
        $this->artisan('content:import', ['--path' => $this->fixtureDir, '--sync' => true])->assertFailed();
        $this->assertDatabaseCount('lessons', 0);
    }

    public function test_the_real_frontend_data_imports_completely(): void
    {
        $this->artisan('content:import')->assertSuccessful();

        $source = rtrim(config('content.source'), '/\\');
        $read = fn (string $file) => json_decode(file_get_contents("{$source}/{$file}"), true);
        $meta = $read('meta.json');
        $expected = [
            'levels' => count($meta['levels']),
            'lessons' => collect($meta['levels'])->sum(fn ($lv) => count($lv['lessons'])),
            'lesson_sections' => collect($meta['levels'])->sum(fn ($lv) => collect($read("lessons/l{$lv['l']}.json"))->sum(fn ($ls) => count($ls['secs']))),
            'items' => collect($read('items.json'))->pluck('id')->unique()->count(),
            'topics' => count($read('topics.json')),
        ];
        $this->assertSame(
            $expected,
            collect(array_keys($expected))->mapWithKeys(fn ($t) => [$t => DB::table($t)->count()])->all(),
        );
        $this->assertSame(['words'], Lesson::where('number', 2)->first()->free_steps);
    }
}
