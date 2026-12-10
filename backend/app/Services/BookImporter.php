<?php

namespace App\Services;

use App\Enums\ImportMode;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Imports the Reading bookshelf and the characters from the app's files (D-50): shelf.json
 * (shelves + books), <book>/chNN.json chapters, and src/data/cast.json. Same modes as
 * ContentImporter: insert-only by default; update/sync overwrite text. Nothing is deleted.
 */
class BookImporter
{
    /** Avatar drawing values kept in characters.look; the rest are columns. */
    private const LOOK_KEYS = ['bg', 'skin', 'hair', 'style', 'top', 'glasses', 'collar'];

    private ImportMode $mode = ImportMode::Insert;

    /** @return array<string, int> */
    public function import(string $booksDir, string $castFile, ImportMode $mode = ImportMode::Insert): array
    {
        $this->mode = $mode;
        $shelf = $this->read(rtrim($booksDir, '/'.DIRECTORY_SEPARATOR).'/shelf.json');
        $cast = $this->read($castFile);

        return DB::transaction(fn () => [
            'characters' => $this->characters($cast),
            'shelves' => $this->shelves($shelf['shelves']),
            'books' => $this->books($shelf['books']),
            'book_chapters' => $this->chapters($booksDir, $shelf['books']),
        ]);
    }

    private function characters(array $cast): int
    {
        $rows = [];
        foreach (array_keys($cast) as $i => $slug) {
            $c = $cast[$slug];
            $rows[] = [
                'slug' => $slug,
                'name' => $c['name'],
                'name_is_arabic' => ! empty($c['ar']),
                'look' => json_encode(array_intersect_key($c, array_flip(self::LOOK_KEYS))),
                'photo' => $c['photo'] ?? null,
                'photo_position' => $c['pos'] ?? null,
                'position' => $i + 1,
            ];
        }

        return $this->write('characters', $rows, ['slug'], ['name', 'name_is_arabic', 'look', 'photo', 'photo_position']);
    }

    private function shelves(array $shelves): int
    {
        $rows = array_map(fn ($s, $i) => [
            'slug' => $s['id'], 'title' => $s['t'], 'subtitle' => $s['s'] ?? null, 'position' => $i + 1,
        ], $shelves, array_keys($shelves));

        return $this->write('shelves', $rows, ['slug'], ['title', 'subtitle']);
    }

    private function books(array $books): int
    {
        $shelfIds = DB::table('shelves')->pluck('id', 'slug');
        $rows = array_map(fn ($b, $i) => [
            'slug' => $b['id'],
            'shelf_id' => $shelfIds[$b['shelf']] ?? throw new RuntimeException("Book {$b['id']}: unknown shelf"),
            'title' => $b['title'],
            'title_fa' => $b['fa'],
            'blurb' => $b['blurb'] ?? null,
            'cover' => json_encode($b['cover']),
            'people' => json_encode($b['people']),
            'position' => $i + 1,
        ], $books, array_keys($books));

        return $this->write('books', $rows, ['slug'], ['shelf_id', 'title', 'title_fa', 'blurb', 'cover', 'people']);
    }

    /** A chapter's title comes from the book's list; its body from chNN.json when written. */
    private function chapters(string $booksDir, array $books): int
    {
        $bookIds = DB::table('books')->pluck('id', 'slug');
        $rows = [];
        foreach ($books as $b) {
            foreach ($b['chapters'] as $i => [$title, $titleFa]) {
                $file = sprintf('%s/%s/ch%02d.json', rtrim($booksDir, '/'.DIRECTORY_SEPARATOR), $b['id'], $i + 1);
                $body = is_file($file) ? $this->read($file) : [];
                $json = fn (string $key) => isset($body[$key]) ? json_encode($body[$key], JSON_UNESCAPED_UNICODE) : null;
                $rows[] = [
                    'book_id' => $bookIds[$b['id']],
                    'number' => $i + 1,
                    'title' => $title,
                    'title_fa' => $titleFa,
                    'answers' => $json('answers'),
                    'words' => $json('words'),
                    'quiz' => $json('quiz'),
                ];
            }
        }

        return $this->write('book_chapters', $rows, ['book_id', 'number'], ['title', 'title_fa', 'answers', 'words', 'quiz']);
    }

    private function write(string $table, array $rows, array $keys, array $updatable): int
    {
        $now = now();
        $rows = array_map(fn ($r) => $r + ['created_at' => $now, 'updated_at' => $now], $rows);

        return $this->mode->overwrites()
            ? DB::table($table)->upsert($rows, $keys, [...$updatable, 'updated_at'])
            : DB::table($table)->insertOrIgnore($rows);
    }

    private function read(string $path): array
    {
        if (! is_file($path)) {
            throw new RuntimeException("Content file not found: {$path}");
        }

        return json_decode(file_get_contents($path), true, flags: JSON_THROW_ON_ERROR);
    }
}
