<?php

namespace App\Services\Inbox;

use App\Enums\InboxEntryKind;
use App\Enums\ItemKind;
use App\Exceptions\RuleViolation;
use App\Models\Book;
use App\Models\PhraseCategory;
use App\Models\Shelf;
use App\Support\FrontendContent;
use ErrorException;
use Illuminate\Support\Collection;
use InvalidArgumentException;
use JsonException;
use TypeError;
use ZipArchive;

/**
 * Reads the export ZIP of the Telegram collector bot (alrawsha-bot, D-48) without extracting it.
 *
 * The ZIP's files, all JSON: manifest (schema version, sha256 per file), items.new.json and
 * sections.new.json (frontend format, lesson assigned), duplicates.json (merge requests into site
 * words), needs_assignment.json (entries without a lesson) and kb_entries.json, which carries the
 * bot's id (`bot_uid`) of every entry. items and sections lack that id, so it is looked up in
 * kb_entries: by the word's public id, and for sections by lesson, kind and title in order.
 *
 * Any problem refuses the whole file with a Persian message; nothing is half-read.
 */
final class BotExportReader
{
    public const ORIGIN = 'bot_export';

    private const MANIFEST = 'manifest.json';

    private const CHAPTERS = 'chapters.new.json'; // since schema 2

    private const DATA_FILES = ['items.new.json', 'sections.new.json', 'kb_entries.json', 'needs_assignment.json', 'duplicates.json'];

    /** Merge requests are the only duplicates that become entries; "kept_separate" ones are already new words. */
    private const MERGE_ACTION = 'merge';

    /** Additions suggested for an existing word => payload keys of a merge entry. */
    private const ADDITIONS = ['e' => 'examples', 'pl' => 'plural', 'p' => 'verb_pattern', 'm_alternative' => 'meaning_alternative'];

    /** @return list<InboxCandidate> */
    public function read(string $path): array
    {
        $files = $this->open($path);
        $kb = collect($files['kb_entries.json']);

        try {
            return [
                ...$this->items($files['items.new.json'], $kb, collect($files['duplicates.json'])),
                ...$this->sections($files['sections.new.json'], $kb),
                ...$this->merges($files['duplicates.json']),
                ...$this->unassigned($files['needs_assignment.json']),
                ...$this->chapters($files[self::CHAPTERS] ?? []),
            ];
        } catch (ErrorException|TypeError) { // a missing key or a value of the wrong type
            $this->refuse('ساختار فایل خروجی ربات درست نیست.');
        }
    }

    /** @return list<InboxCandidate> */
    private function items(array $items, Collection $kb, Collection $duplicates): array
    {
        $uids = $kb->whereNull('payload.section_kind')->whereNotNull('payload.alrawsha_id')
            ->pluck('payload.bot_uid', 'payload.alrawsha_id');
        $similar = $duplicates->where('action', '!=', self::MERGE_ACTION)->whereNotNull('existing')
            ->pluck('existing.id', 'new_id');

        return array_map(fn (array $d) => new InboxCandidate(
            $this->key($uids[$d['id']] ?? "item-{$d['id']}"),
            InboxEntryKind::Item,
            "{$d['l']}-{$d['h']}",
            $similar[$d['id']] ?? null,
            ['public_id' => $d['id'], ...$this->item($d), ...$this->phraseCategory($d)],
        ), $items);
    }

    /** @return list<InboxCandidate> */
    private function sections(array $lessons, Collection $kb): array
    {
        // Bot ids of the sections, queued per lesson + kind + title in the order the bot wrote them.
        $queues = $kb->whereNotNull('payload.section_kind')->whereNotNull('payload.level')
            ->groupBy(fn (array $e) => $this->sectionSlot($e['payload']['level'], $e['payload']['lesson'], $e['payload']['section_kind'], $e['payload']['title']))
            ->map(fn (Collection $entries) => $entries->pluck('payload.bot_uid')->all())
            ->all();

        $candidates = [];
        foreach ($lessons as $lesson) {
            foreach ($lesson['secs'] as $s) {
                $section = $this->section($s);
                $slot = $this->sectionSlot($lesson['l'], $lesson['h'], $s['k'], $s['t']);
                $uid = (empty($queues[$slot]) ? null : array_shift($queues[$slot]))
                    ?? 'section-'.sha1($slot.json_encode($section['body']));
                $candidates[] = new InboxCandidate($this->key($uid), InboxEntryKind::Section, "{$lesson['l']}-{$lesson['h']}", null, $section);
            }
        }

        return $candidates;
    }

    /** @return list<InboxCandidate> */
    private function merges(array $duplicates): array
    {
        return collect($duplicates)
            ->where('action', self::MERGE_ACTION)
            ->map(fn (array $d) => new InboxCandidate(
                $this->key($d['bot']['uid']),
                InboxEntryKind::Merge,
                null,
                $d['existing']['id'] ?? $this->refuse("درخواست تکمیل «{$d['bot']['a']}» کلمه‌ی موجودی ندارد."),
                collect(self::ADDITIONS)
                    ->mapWithKeys(fn (string $key, string $short) => [$key => $d['suggested_additions'][$short] ?? null])
                    ->all(),
            ))
            ->values()->all();
    }

    /** Entries the bot left without a lesson: the admin picks one before approving. @return list<InboxCandidate> */
    private function unassigned(array $entries): array
    {
        return array_map(fn (array $e) => $e['section_kind']
            ? new InboxCandidate($this->key($e['uid']), InboxEntryKind::Section, null, null, $this->section([
                'k' => $e['section_kind'], 't' => $e['title'] ?? '', 'g' => $e['grammar_cat'],
                ...$this->sectionText($e),
            ]))
            : new InboxCandidate($this->key($e['uid']), InboxEntryKind::Item, null, null, [
                'public_id' => null, ...$this->item(['s' => $e['kind'], ...$e]), ...$this->phraseCategory($e),
            ]), $entries);
    }

    /** @return list<InboxCandidate> */
    private function chapters(array $chapters): array
    {
        $shelves = Shelf::pluck('slug')->flip();
        $books = Book::pluck('slug')->flip();

        return array_map(function (array $c) use ($shelves, $books) {
            if (! isset($shelves[$c['shelf']])) {
                $this->refuse("قفسه‌ی «{$c['shelf']}» وجود ندارد.");
            }
            if ($c['book'] !== null && ! isset($books[$c['book']])) {
                $this->refuse("کتاب «{$c['book']}» وجود ندارد.");
            }
            if ($c['book'] === null && blank($c['book_title'])) {
                $this->refuse('داستان تازه عنوان کتاب ندارد.');
            }
            $paragraphs = array_map(fn (array $p) => ['ar' => (string) $p['ar'], 'fa' => (string) $p['fa']], $c['paragraphs']);
            if (blank($c['title']) || $paragraphs === []) {
                $this->refuse('یکی از فصل‌ها عنوان یا متن ندارد.');
            }

            return new InboxCandidate($this->key($c['uid']), InboxEntryKind::Chapter, null, null, [
                'shelf' => $c['shelf'],
                'book' => $c['book'],
                'book_title' => $c['book_title'] ?? null,
                'book_title_fa' => $c['book_title_fa'] ?? null,
                'title' => $c['title'],
                'title_fa' => $c['title_fa'] ?? '',
                'paragraphs' => $paragraphs,
            ]);
        }, $chapters);
    }

    /** The phrase group ("pc" slug, schema 2) of a word; an unknown slug refuses the file. */
    private function phraseCategory(array $d): array
    {
        $slug = $d['pc'] ?? null;
        if (blank($slug)) {
            return [];
        }
        if (! PhraseCategory::where('slug', $slug)->exists()) {
            $this->refuse("گروه عبارت «{$slug}» وجود ندارد.");
        }

        return ['phrase_category' => $slug];
    }

    /** The body fields of a section kind, from an unassigned entry's text. */
    private function sectionText(array $e): array
    {
        return match ($e['section_kind']) {
            'd' => ['lines' => array_map(fn (array $t) => [
                'ar' => isset($t['speaker']) ? "{$t['speaker']}: {$t['ar']}" : $t['ar'],
                'fa' => $t['fa'] ?? '',
            ], $e['turns'] ?: [['ar' => $e['a'], 'fa' => $e['m']]])],
            'p' => ['ar' => $e['a'], 'fa' => $e['m'] ?? ''],
            'g' => ['html' => collect([$e['a'], $e['m']])->filter()->map(fn (string $line) => '<p>'.e($line).'</p>')->join('')],
            default => $this->refuse("نوع بخش «{$e['section_kind']}» شناخته نیست."),
        };
    }

    private function item(array $d): array
    {
        $item = FrontendContent::item($d);
        if (! in_array($item['kind'], ItemKind::values(), true) || blank($item['arabic']) || blank($item['meaning'])) {
            $this->refuse("مدخل «{$item['arabic']}» ناقص است (نوع، متن عربی یا معنی).");
        }

        return $item;
    }

    private function section(array $s): array
    {
        try {
            return FrontendContent::section($s);
        } catch (InvalidArgumentException) {
            $this->refuse('نوع یکی از بخش‌ها شناخته نیست.');
        }
    }

    private function sectionSlot(int $level, int $lesson, string $kind, ?string $title): string
    {
        return "{$level}-{$lesson}|{$kind}|{$title}";
    }

    private function key(string $id): string
    {
        return self::ORIGIN.':'.$id;
    }

    /** @return array<string, array<mixed>> decoded JSON per file name, checked against the manifest */
    private function open(string $path): array
    {
        $zip = new ZipArchive;
        if ($zip->open($path, ZipArchive::RDONLY) !== true) {
            $this->refuse('فایل ZIP معتبر نیست.');
        }

        try {
            $manifest = $this->json($zip, self::MANIFEST);
            $version = $manifest['schema_version'] ?? null;
            if (! in_array($version, config('admin.inbox.bot_schema_versions'), true)) {
                $this->refuse('نسخه‌ی فایل خروجی ربات پشتیبانی نمی‌شود.');
            }
            $names = $version >= config('admin.inbox.chapters_since_version') ? [...self::DATA_FILES, self::CHAPTERS] : self::DATA_FILES;

            return collect($names)->mapWithKeys(function (string $name) use ($zip, $manifest) {
                $raw = $this->raw($zip, $name);
                if (! hash_equals((string) ($manifest['checksums'][$name] ?? ''), hash('sha256', $raw))) {
                    $this->refuse("فایل {$name} با manifest نمی‌خواند (ناقص یا دست‌کاری‌شده).");
                }

                return [$name => $this->decode($raw, $name)];
            })->all();
        } finally {
            $zip->close();
        }
    }

    private function json(ZipArchive $zip, string $name): array
    {
        return $this->decode($this->raw($zip, $name), $name);
    }

    private function raw(ZipArchive $zip, string $name): string
    {
        $stat = $zip->statName($name);
        if ($stat === false) {
            $this->refuse("فایل {$name} در ZIP نیست.");
        }
        if ($stat['size'] > config('admin.inbox.max_json_bytes')) {
            $this->refuse("فایل {$name} بیش از حد بزرگ است.");
        }

        return $zip->getFromName($name);
    }

    private function decode(string $raw, string $name): array
    {
        try {
            $data = json_decode($raw, true, 64, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            $this->refuse("فایل {$name} JSON معتبر نیست.");
        }

        return is_array($data) ? $data : $this->refuse("فایل {$name} ساختار درستی ندارد.");
    }

    private function refuse(string $message): never
    {
        throw new RuleViolation($message);
    }
}
