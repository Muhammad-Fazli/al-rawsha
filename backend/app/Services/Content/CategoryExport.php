<?php

namespace App\Services\Content;

use App\Enums\ItemKind;
use App\Enums\WordRole;
use App\Models\Book;
use App\Models\GrammarCategory;
use App\Models\Level;
use App\Models\PhraseCategory;
use App\Models\Shelf;
use App\Models\Topic;
use App\Support\FrontendContent;

/**
 * Every category the app has, without any words (D-50), for the collector bot: levels and lessons,
 * topics, phrase groups, grammar groups, word kinds and roles, lesson section kinds, shelves and books.
 * Keys match the app's files so the bot can read it like its taxonomy.
 */
class CategoryExport
{
    public const SCHEMA_VERSION = 1;

    /** @return array<string, mixed> */
    public function build(): array
    {
        $published = fn ($q) => $q->published();

        return [
            'schema_version' => self::SCHEMA_VERSION,
            'generated_at' => now()->toIso8601String(),
            'levels' => Level::query()->published()->orderBy('number')->with(['lessons' => $published])->get()
                ->map(fn (Level $lv) => [
                    'l' => $lv->number,
                    't' => $lv->title,
                    'lessons' => $lv->lessons->sortBy('number')->map(fn ($ls) => ['h' => $ls->number, 'key' => "{$lv->number}-{$ls->number}", 't' => $ls->title])->values(),
                ]),
            'topics' => Topic::query()->published()->orderBy('position')->get()->map->only('slug', 'title', 'icon'),
            'phrase_categories' => PhraseCategory::query()->published()->orderBy('position')->get()->map->only('slug', 'title'),
            'grammar_categories' => GrammarCategory::query()->published()->orderBy('position')->get()->map->only('number', 'title'),
            'item_kinds' => ItemKind::values(),
            'word_roles' => collect(WordRole::cases())->map(fn (WordRole $r) => ['key' => $r->value, 'title' => $r->getLabel()]),
            'section_kinds' => FrontendContent::SECTION_TYPES,
            'shelves' => Shelf::query()->published()->orderBy('position')->get()->map->only('slug', 'title'),
            'books' => Book::query()->published()->orderBy('position')->with('shelf:id,slug')->get()
                ->map(fn (Book $b) => ['slug' => $b->slug, 'shelf' => $b->shelf->slug, 'title' => $b->title, 'title_fa' => $b->title_fa]),
        ];
    }

    public function toJson(): string
    {
        return json_encode($this->build(), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n";
    }
}
