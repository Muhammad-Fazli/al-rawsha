<?php

namespace Tests\Feature\Content;

use App\Enums\ContentStatus;
use App\Enums\WordRole;
use App\Models\BookChapter;
use App\Models\Character;
use App\Models\Item;
use App\Models\PhraseCategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

/** D-50: groups, roles, characters and books come from the database and reach the app through the API. */
class AppContentTest extends TestCase
{
    use BuildsContentFixture, RefreshDatabase;

    public function test_import_brings_groups_roles_characters_and_books(): void
    {
        $this->importFixture();

        $this->assertSame('greet', Item::where('public_id', '101abcx')->first()->phraseCategory->slug);
        $this->assertSame(WordRole::Particle, Item::where('public_id', '101abc')->first()->role);
        $this->assertDatabaseHas('grammar_categories', ['number' => 1, 'title' => 'زمان‌ها']);
        $this->assertSame(['bg' => ['#fff', '#000'], 'skin' => '#eee', 'style' => 'long'], Character::first()->look);
        $this->assertDatabaseCount('book_chapters', 2);
        $this->assertNull(BookChapter::where('number', 2)->first()->answers); // not written yet
    }

    public function test_catalog_items_and_chapters_serve_the_published_content(): void
    {
        $this->importFixture();
        PhraseCategory::where('slug', 'other')->update(['status' => ContentStatus::Hidden]);

        $catalog = $this->getJson('/api/v1/catalog')->assertOk()->assertHeader('Cache-Control', 'no-cache, public')->json('data');
        $this->assertSame([['slug' => 'greet', 'title' => 'احوال‌پرسی']], $catalog['phrase_categories']);
        $this->assertSame('ضمایر', $catalog['grammar_categories'][0]['title']);
        $this->assertSame('رنا', $catalog['characters']['rana']['name']);
        $this->assertSame([1, 2], array_column($catalog['books'][0]['chapters'], 'number'));

        $items = collect($this->getJson('/api/v1/items')->json('data'))->keyBy('id');
        $this->assertSame('greet', $items['101abcx']['pc']);
        $this->assertSame('حرف', $items['101abc']['r']);

        $this->getJson('/api/v1/books/b1/chapters/1')->assertOk()->assertJsonPath('data.answers.0.who', 'rana');
        $this->getJson('/api/v1/books/b1/chapters/1')->assertJsonPath('data.paragraphs', []);
        BookChapter::where('number', 1)->update(['paragraphs' => [['ar' => 'ا', 'fa' => 'ب']]]);
        $this->getJson('/api/v1/books/b1/chapters/1')->assertJsonPath('data.paragraphs.0.fa', 'ب');
        BookChapter::where('number', 1)->update(['status' => ContentStatus::Draft]);
        $this->getJson('/api/v1/books/b1/chapters/1')->assertNotFound();
    }

    public function test_categories_file_lists_every_group_without_words(): void
    {
        $this->importFixture();
        $path = $this->fixtureDir.'/categories-out.json';

        $this->artisan('content:categories', ['--path' => $path])->assertSuccessful();

        $file = json_decode(File::get($path), true);
        $this->assertSame(['1-1', '1-2'], array_column($file['levels'][0]['lessons'], 'key'));
        $this->assertSame(['greet', 'other'], array_column($file['phrase_categories'], 'slug'));
        $this->assertSame(['noun', 'particle', 'verb'], array_column($file['word_roles'], 'key'));
        $this->assertStringNotContainsString('مرحبا', File::get($path));
    }
}
