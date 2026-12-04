<?php

namespace Tests\Feature\Content;

use Illuminate\Support\Facades\File;

/**
 * Writes a tiny course in the frontend's src/data format: level 1 with two lessons.
 * Lesson 1-1 has no verbs; lesson 1-2 has one.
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
            ['id' => '101abc', 'a' => 'مرحبا', 'm' => 'سلام', 's' => 'word', 'l' => 1, 'h' => 1, 'e' => ['مرحبا يا صديقي'], 'pl' => 'مراحب'],
            ['id' => '101abcx', 'a' => 'كيفك', 'm' => 'حالت چطوره', 's' => 'idiom', 'l' => 1, 'h' => 1, 'e' => []],
            ['id' => '102xyz', 'a' => 'راح', 'm' => 'رفت', 's' => 'verb', 'l' => 1, 'h' => 2, 'e' => [], 'p' => 'ع (به/روی)'],
        ]);
        $this->writeFixture('topics.json', [['slug' => 't1', 't' => 'احوال‌پرسی', 'icon' => 'hand', 'L' => [[1, 1], [1, 2]]]]);

        return $this->fixtureDir;
    }

    protected function importFixture(array $options = []): void
    {
        $this->artisan('content:import', ['--path' => $this->fixtureDir ?? $this->makeFixture(), ...$options])->assertSuccessful();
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
