<?php

namespace App\Services;

use App\Enums\LessonStep;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Imports the course content from the frontend's JSON files (src/data) — G1-06, D-23.
 *
 * Default mode only inserts what is missing (matched on natural keys), so it is safe to
 * re-run and never overwrites admin edits. "update" mode refreshes text from the source
 * but still never touches free_steps (access rules belong to the admin) and never deletes.
 */
class ContentImporter
{
    private const SECTION_TYPES = ['d' => 'dialogue', 'g' => 'grammar', 'p' => 'passage'];

    /** Only used for levels that don't exist yet; editable in the admin panel afterwards. */
    private const LEVEL_TITLES = [1 => 'مبتدی', 2 => 'متوسط', 3 => 'پیشرفته'];

    private bool $update = false;

    /** @return array<string, int> rows inserted (or upserted in update mode) per table */
    public function import(string $dir, bool $update = false): array
    {
        $this->update = $update;
        $meta = $this->read($dir, 'meta.json');
        $items = $this->read($dir, 'items.json');
        $topics = $this->read($dir, 'topics.json');
        $bodies = [];
        foreach ($meta['levels'] as $level) {
            $bodies[$level['l']] = $this->read($dir, "lessons/l{$level['l']}.json");
        }

        return DB::transaction(fn () => [
            'levels' => $this->levels($meta['levels']),
            'lessons' => $this->lessons($meta['levels']),
            'sections' => $this->sections($bodies),
            'items' => $this->items($items),
            'topics' => $this->topics($topics),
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
                    $rows[] = [
                        'lesson_id' => $lessonIds[$l.'-'.($i + 1)] ?? throw new RuntimeException("Unknown lesson {$l}-".($i + 1)),
                        'position' => $pos,
                        'type' => self::SECTION_TYPES[$s['k']] ?? throw new RuntimeException("Unknown section kind {$s['k']}"),
                        'title' => $s['t'],
                        'grammar_cat' => $s['g'] ?? null,
                        'body' => json_encode(match ($s['k']) {
                            'd' => ['lines' => $s['lines']],
                            'g' => ['html' => $s['html']],
                            'p' => ['ar' => $s['ar'], 'fa' => $s['fa']],
                        }, JSON_UNESCAPED_UNICODE),
                    ];
                }
            }
        }

        return $this->write('lesson_sections', $rows, ['lesson_id', 'position'], ['type', 'title', 'grammar_cat', 'body']);
    }

    private function items(array $items): int
    {
        $lessonIds = $this->lessonIds();
        $rows = [];
        foreach ($items as $rank => $d) {
            $rows[] = [
                'public_id' => $d['id'],
                'lesson_id' => $lessonIds[$d['l'].'-'.$d['h']] ?? throw new RuntimeException("Item {$d['id']}: unknown lesson"),
                'kind' => $d['s'],
                'arabic' => $d['a'],
                'meaning' => $d['m'],
                'examples' => empty($d['e']) ? null : json_encode($d['e'], JSON_UNESCAPED_UNICODE),
                'plural' => $d['pl'] ?? null,
                'verb_pattern' => $d['p'] ?? null,
                'rank' => $rank + 1,
                'position' => $rank + 1, // in-lesson order starts as frequency order (D-44)
            ];
        }

        return $this->write('items', $rows, ['public_id'], ['kind', 'arabic', 'meaning', 'examples', 'plural', 'verb_pattern', 'rank']);
    }

    private function topics(array $topics): int
    {
        $rows = array_map(fn ($t, $i) => [
            'slug' => $t['slug'], 'title' => $t['t'], 'icon' => $t['icon'], 'position' => $i + 1,
        ], $topics, array_keys($topics));
        $count = $this->write('topics', $rows, ['slug'], ['title', 'icon', 'position']);

        $topicIds = DB::table('topics')->pluck('id', 'slug');
        $lessonIds = $this->lessonIds();
        $links = [];
        foreach ($topics as $t) {
            foreach ($t['L'] as $pos => [$l, $h]) {
                $links[] = ['topic_id' => $topicIds[$t['slug']], 'lesson_id' => $lessonIds["$l-$h"], 'position' => $pos + 1];
            }
        }
        DB::table('lesson_topic')->insertOrIgnore($links); // pivot: always insert-only

        return $count;
    }

    /** Insert missing rows (default) or upsert the given columns (update mode). */
    private function write(string $table, array $rows, array $keys, array $updatable): int
    {
        $now = now();
        $rows = array_map(fn ($r) => $r + ['created_at' => $now, 'updated_at' => $now], $rows);
        $total = 0;
        foreach (array_chunk($rows, 500) as $chunk) {
            $total += $this->update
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
