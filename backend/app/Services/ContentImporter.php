<?php

namespace App\Services;

use App\Enums\ContentStatus;
use App\Enums\ImportMode;
use App\Enums\LessonStep;
use App\Enums\WordRole;
use App\Models\Item;
use App\Models\LessonSection;
use App\Models\PhraseCategory;
use App\Models\Topic;
use App\Support\FrontendContent;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Imports the course content from the frontend's JSON files (src/data) — G1-06, D-23, D-49.
 *
 * Insert mode (default) only adds what is missing (matched on natural keys), so it is safe to
 * re-run and never overwrites admin edits. Update mode refreshes text from the files. Sync mode
 * makes the course match the files after a rewrite: words also move to their lesson and order,
 * and words and sections the files no longer have are hidden, never deleted, so learners' data
 * stays (D-44). Rows the admin panel created or changed (they have a revision) are never hidden.
 * No mode touches free_steps (access rules belong to the admin) or deletes a row.
 */
class ContentImporter
{
    /** Only used for levels that don't exist yet; editable in the admin panel afterwards. */
    private const LEVEL_TITLES = [1 => 'مبتدی', 2 => 'متوسط', 3 => 'پیشرفته'];

    private const CHUNK = 500;

    private ImportMode $mode = ImportMode::Insert;

    /** @return array<string, int> rows written per table (plus rows hidden, in sync mode) */
    public function import(string $dir, ImportMode $mode = ImportMode::Insert): array
    {
        $this->mode = $mode;
        $meta = $this->read($dir, 'meta.json');
        $items = $this->read($dir, 'items.json');
        $topics = $this->read($dir, 'topics.json');
        $categories = $this->read($dir, 'categories.json');
        $phraseMap = $this->read($dir, 'phrase-cats.json');
        $roles = $this->read($dir, 'word-roles.json');
        $bodies = [];
        foreach ($meta['levels'] as $level) {
            $bodies[$level['l']] = $this->read($dir, "lessons/l{$level['l']}.json");
        }

        return DB::transaction(fn () => [
            'levels' => $this->levels($meta['levels']),
            'lessons' => $this->lessons($meta['levels']),
            'sections' => $this->sections($bodies),
            'phrase_categories' => $this->phraseCategories($categories['phraseCats']),
            'grammar_categories' => $this->grammarCategories($categories['grammarCats']),
            'topics' => $this->topics($topics),
            'items' => $this->items($items, $phraseMap, $roles),
            ...$this->mode === ImportMode::Sync ? [
                'sections_hidden' => $this->hideMissingSections($bodies),
                'items_hidden' => $this->hideMissingItems($items),
                'groups_hidden' => $this->hideMissingGroups($topics, $categories['phraseCats']),
            ] : [],
        ]);
    }

    private function levels(array $levels): int
    {
        $rows = array_map(fn ($lv) => [
            'number' => $lv['l'],
            'title' => self::LEVEL_TITLES[$lv['l']] ?? "سطح {$lv['l']}",
            'intro' => $lv['intro'] ?? null,
        ], $levels);

        return $this->write('levels', $rows, ['number'], ['intro']);
    }

    private function lessons(array $levels): int
    {
        $levelIds = DB::table('levels')->pluck('id', 'number');
        $rows = [];
        foreach ($levels as $lv) {
            foreach ($lv['lessons'] as $ls) {
                $rows[] = [
                    'level_id' => $levelIds[$lv['l']],
                    'number' => $ls['h'],
                    'position' => $ls['h'],
                    'title' => $ls['t'],
                    'intro' => $ls['intro'] ?? null,
                    'free_steps' => json_encode(LessonStep::defaultFree($ls['h'])),
                ];
            }
        }

        return $this->write('lessons', $rows, ['level_id', 'number'], ['title', 'intro']);
    }

    private function sections(array $bodies): int
    {
        $lessonIds = $this->lessonIds();
        $rows = [];
        foreach ($bodies as $l => $lessons) {
            foreach ($lessons as $i => $lesson) {
                foreach ($lesson['secs'] as $pos => $s) {
                    $section = FrontendContent::section($s);
                    $rows[] = [
                        'lesson_id' => $lessonIds[$l.'-'.($i + 1)] ?? throw new RuntimeException("Unknown lesson {$l}-".($i + 1)),
                        'position' => $pos,
                        ...$section,
                        'body' => json_encode($section['body'], JSON_UNESCAPED_UNICODE),
                    ];
                }
            }
        }

        return $this->write('lesson_sections', $rows, ['lesson_id', 'position'], ['type', 'title', 'grammar_cat', 'body']);
    }

    private function phraseCategories(array $cats): int
    {
        $rows = array_map(fn ($c, $i) => ['slug' => $c['slug'], 'title' => $c['t'], 'position' => $i + 1], $cats, array_keys($cats));

        return $this->write('phrase_categories', $rows, ['slug'], ['title', 'position']);
    }

    /** The list index is the grammar_cat value lesson sections hold. */
    private function grammarCategories(array $titles): int
    {
        $rows = array_map(fn ($t, $i) => ['number' => $i, 'title' => $t, 'position' => $i + 1], $titles, array_keys($titles));

        return $this->write('grammar_categories', $rows, ['number'], ['title', 'position']);
    }

    /**
     * @param  array<string, string>  $phraseMap  item id => phrase category slug
     * @param  array<string, string>  $roles  item id => role label («اسم», «حرف», «فعل»)
     */
    private function items(array $items, array $phraseMap, array $roles): int
    {
        $lessonIds = $this->lessonIds();
        $levelIds = DB::table('levels')->pluck('id', 'number');
        $topicIds = DB::table('topics')->pluck('id', 'slug');
        $phraseIds = DB::table('phrase_categories')->pluck('id', 'slug');
        $rows = [];
        foreach ($items as $rank => $d) {
            $item = FrontendContent::item($d);
            $lessoned = isset($d['h']); // no `h`: the word belongs to a level only (D-52)
            $rows[] = [
                'public_id' => $d['id'],
                'lesson_id' => $lessoned ? $lessonIds[$d['l'].'-'.$d['h']] ?? throw new RuntimeException("Item {$d['id']}: unknown lesson") : null,
                'level_id' => $lessoned ? null : $levelIds[$d['l']] ?? throw new RuntimeException("Item {$d['id']}: unknown level"),
                'topic_id' => isset($d['tp']) ? $topicIds[$d['tp']] ?? throw new RuntimeException("Item {$d['id']}: unknown topic {$d['tp']}") : null,
                'subtopic' => $d['st'] ?? null, // D-53
                'vocab_parent' => $d['u'] ?? null,
                'phrase_category_id' => isset($phraseMap[$d['id']]) ? $phraseIds[$phraseMap[$d['id']]] ?? null : null,
                'role' => isset($roles[$d['id']]) ? WordRole::fromLabel($roles[$d['id']])?->value : null,
                ...$item,
                'examples' => $item['examples'] === null ? null : json_encode($item['examples'], JSON_UNESCAPED_UNICODE),
                'example_translations' => empty($d['ef']) ? null : json_encode(array_values($d['ef']), JSON_UNESCAPED_UNICODE),
                'rank' => $rank + 1,
                'position' => $rank + 1, // in-lesson order starts as frequency order (D-44)
            ];
        }

        $text = ['topic_id', 'subtopic', 'vocab_parent', 'phrase_category_id', 'role', 'kind', 'arabic', 'meaning', 'examples', 'example_translations', 'plural', 'verb_pattern', 'rank'];

        // Sync also moves a word to the lesson (or level), topic and place the files give it.
        return $this->write('items', $rows, ['public_id'], $this->mode === ImportMode::Sync ? [...$text, 'lesson_id', 'level_id', 'topic_id', 'position'] : $text);
    }

    private function topics(array $topics): int
    {
        $rows = array_map(fn ($t, $i) => [
            'slug' => $t['slug'], 'title' => $t['t'], 'icon' => $t['icon'], 'position' => $i + 1,
            'subtopics' => empty($t['subs']) ? null : json_encode($t['subs'], JSON_UNESCAPED_UNICODE),
        ], $topics, array_keys($topics));

        return $this->write('topics', $rows, ['slug'], ['title', 'icon', 'subtopics', 'position']);
    }

    /** Hides each lesson's sections past the number the files give it. */
    private function hideMissingSections(array $bodies): int
    {
        $lessonIds = $this->lessonIds();
        $hidden = 0;
        foreach ($bodies as $l => $lessons) {
            foreach ($lessons as $i => $lesson) {
                $hidden += $this->hide(LessonSection::class, DB::table('lesson_sections')
                    ->where('lesson_id', $lessonIds[$l.'-'.($i + 1)])
                    ->where('position', '>=', count($lesson['secs'])));
            }
        }

        return $hidden;
    }

    /** Hides words the files no longer have. */
    private function hideMissingItems(array $items): int
    {
        return $this->hide(Item::class, DB::table('items')->whereNotIn('public_id', array_column($items, 'id')));
    }

    /** Hides topics and phrase categories the files no longer list. */
    private function hideMissingGroups(array $topics, array $phraseCats): int
    {
        return $this->hide(Topic::class, DB::table('topics')->whereNotIn('slug', array_column($topics, 'slug')))
            + $this->hide(PhraseCategory::class, DB::table('phrase_categories')->whereNotIn('slug', array_column($phraseCats, 'slug')));
    }

    /** @param class-string<Model> $model */
    private function hide(string $model, Builder $rows): int
    {
        $table = $rows->from;

        return $rows->where('status', '!=', ContentStatus::Hidden->value)
            ->whereNotExists(fn (Builder $q) => $q->from('content_revisions')
                ->where('revisionable_type', (new $model)->getMorphClass())
                ->whereColumn('revisionable_id', "{$table}.id"))
            ->update(['status' => ContentStatus::Hidden->value, 'updated_at' => now()]);
    }

    /** Insert missing rows, or also overwrite the given columns of existing ones (update, sync). */
    private function write(string $table, array $rows, array $keys, array $updatable): int
    {
        $now = now();
        $rows = array_map(fn ($r) => $r + ['created_at' => $now, 'updated_at' => $now], $rows);
        $total = 0;
        foreach (array_chunk($rows, self::CHUNK) as $chunk) {
            $total += $this->mode->overwrites()
                ? DB::table($table)->upsert($chunk, $keys, [...$updatable, 'updated_at'])
                : DB::table($table)->insertOrIgnore($chunk);
        }

        return $total;
    }

    /** @return array<string, int> "l-h" => lesson id */
    private function lessonIds(): array
    {
        return DB::table('lessons')->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->selectRaw("CONCAT(levels.number, '-', lessons.number) as k, lessons.id")
            ->pluck('id', 'k')->all();
    }

    private function read(string $dir, string $file): array
    {
        $path = rtrim($dir, '/\\').DIRECTORY_SEPARATOR.$file;
        if (! is_file($path)) {
            throw new RuntimeException("Content file not found: {$path}");
        }

        return json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
    }
}
