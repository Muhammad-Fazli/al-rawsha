<?php

namespace Tests\Feature\Content;

use Illuminate\Support\Facades\File;

/**
 * Writes a tiny course in the frontend's src/data format: level 1 with two lessons.
 * Lesson 1-1 has no verbs; lesson 1-2 has one. Topic t1 holds the word and the verb.
 */
trait BuildsContentFixture
{
    protected string $fixtureDir;

    protected function makeFixture(): string
    {
        $this->fixtureDir = storage_path('framework/testing/content-'.uniqid());
        File::ensureDirectoryExists($this->fixtureDir.'/lessons');

        $secs = [
            ['k' => 'd', 't' => 'گفتگو', 'lines' => [['ar' => 'مرحبا', 'fa' => 'سلام']]],
            ['k' => 'g', 't' => 'نکته', 'g' => 4, 'html' => '<p>نکته</p>'],
            ['k' => 'p', 't' => 'متن', 'ar' => 'نص', 'fa' => 'متن'],
        ];
        $this->writeFixture('meta.json', ['levels' => [['l' => 1, 'intro' => 'مقدمه', 'lessons' => [
            ['h' => 1, 't' => 'سلام', 'intro' => 'درس اول', 'secs' => []],
            ['h' => 2, 't' => 'ضمیرها', 'intro' => null, 'secs' => []],
        ]]]]);
        $this->writeFixture('lessons/l1.json', [
            ['t' => 'سلام', 'secs' => $secs],
            ['t' => 'ضمیرها', 'secs' => [$secs[0]]],
        ]);
        $this->writeFixture('items.json', [
            ['id' => '101abc', 'a' => 'مرحبا', 'm' => 'سلام', 's' => 'word', 'l' => 1, 'h' => 1, 'e' => ['مرحبا يا صديقي'], 'ef' => ['سلام دوست من'], 'pl' => 'مراحب', 'tp' => 't1'],
            ['id' => '101abcx', 'a' => 'كيفك', 'm' => 'حالت چطوره', 's' => 'idiom', 'l' => 1, 'h' => 1, 'e' => []],
            ['id' => '102xyz', 'a' => 'راح', 'm' => 'رفت', 's' => 'verb', 'l' => 1, 'h' => 2, 'e' => [], 'p' => 'ع (به/روی)', 'tp' => 't1'],
        ]);
        $this->writeFixture('topics.json', [['slug' => 't1', 't' => 'احوال‌پرسی', 'icon' => 'hand']]);
        $this->writeFixture('categories.json', [
            'phraseCats' => [['slug' => 'greet', 't' => 'احوال‌پرسی'], ['slug' => 'other', 't' => 'سایر']],
            'grammarCats' => ['ضمایر', 'زمان‌ها'],
        ]);
        $this->writeFixture('phrase-cats.json', ['101abcx' => 'greet']);
        $this->writeFixture('word-roles.json', ['101abc' => 'حرف']);
        $this->writeFixture('cast.json', [
            'rana' => ['name' => 'رنا', 'ar' => true, 'bg' => ['#fff', '#000'], 'skin' => '#eee', 'style' => 'long', 'photo' => './images/people/rana.jpg', 'pos' => 'center'],
        ]);
        File::ensureDirectoryExists($this->fixtureDir.'/books/b1');
        $this->writeFixture('books/shelf.json', [
            'shelves' => [['id' => 'books', 't' => 'کتاب‌ها', 's' => 'زیرعنوان']],
            'books' => [['id' => 'b1', 'shelf' => 'books', 'title' => 'كتاب', 'fa' => 'کتاب', 'blurb' => null, 'people' => ['rana'], 'cover' => ['#111', '#222'],
                'chapters' => [['شو إسمك؟', 'اسمت چیه؟'], ['من وين؟', 'اهل کجایی؟']]]],
        ]);
        $this->writeFixture('books/b1/ch01.json', ['n' => 1, 'q' => 'شو إسمك؟', 'fa' => 'اسمت چیه؟',
            'answers' => [['who' => 'rana', 'ar' => 'اسمي رنا', 'fa' => 'اسمم رناست']], 'words' => [['a' => 'اسمي', 'm' => 'اسمم']], 'quiz' => [['q' => '؟', 'o' => ['الف', 'ب'], 'a' => 0]]]);

        return $this->fixtureDir;
    }

    protected function importFixture(array $options = []): void
    {
        $dir = $this->fixtureDir ?? $this->makeFixture();
        $this->artisan('content:import', ['--path' => $dir, '--books' => $dir.'/books', ...$options])->assertSuccessful();
    }

    protected function tearDown(): void
    {
        if (isset($this->fixtureDir)) {
            File::deleteDirectory($this->fixtureDir);
        }
        parent::tearDown();
    }

    private function writeFixture(string $file, array $data): void
    {
        File::put($this->fixtureDir.'/'.$file, json_encode($data, JSON_UNESCAPED_UNICODE));
    }
}
