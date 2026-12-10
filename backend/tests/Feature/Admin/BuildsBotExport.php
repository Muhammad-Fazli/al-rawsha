<?php

namespace Tests\Feature\Admin;

use PHPUnit\Framework\Attributes\After;
use ZipArchive;

/** Writes export ZIPs in the shape alrawsha-bot produces (app/export/builder.py); they are deleted after each test. */
trait BuildsBotExport
{
    /** @var list<string> */
    private array $botExports = [];

    #[After]
    protected function deleteBotExports(): void
    {
        array_map('unlink', array_filter($this->botExports, 'is_file'));
    }

    protected function zip(?array $items = null, int $schema = 1, bool $tamper = false, string $note = '', ?array $chapters = null): string
    {
        $items ??= [['id' => '102new', 'a' => 'بيت', 'm' => 'خانه', 's' => 'word', 'l' => 1, 'h' => 2, 'e' => ['بيتي كبير'], 'pl' => 'بيوت']];
        $files = [
            'items.new.json' => $items,
            'sections.new.json' => [['l' => 1, 'h' => 2, 't' => 'ضمیرها', 'start_position' => 1, 'secs' => [
                ['k' => 'd', 't' => 'گفتگوی تازه', 'lines' => [['ar' => 'سامي: كيفك؟', 'fa' => 'خوبی؟']]],
            ]]],
            'kb_entries.json' => [
                ['type' => 'vocab', 'payload' => ['bot_uid' => 'U-WORD', 'alrawsha_id' => '102new', 'section_kind' => null, 'level' => 1, 'lesson' => 2, 'title' => null]],
                ['type' => 'dialogue', 'payload' => ['bot_uid' => 'U-DIALOGUE', 'alrawsha_id' => null, 'section_kind' => 'd', 'level' => 1, 'lesson' => 2, 'title' => 'گفتگوی تازه']],
            ],
            'needs_assignment.json' => [
                ['uid' => 'U-LOOSE', 'kind' => 'idiom', 'section_kind' => null, 'title' => null, 'a' => 'يلا', 'm' => 'بزن بریم', 'e' => [], 'pl' => null, 'p' => null, 'turns' => [], 'grammar_cat' => null],
                ['uid' => 'U-LOOSE-G', 'kind' => null, 'section_kind' => 'g', 'title' => 'هیک', 'a' => 'هيك', 'm' => 'این‌طوری', 'e' => [], 'pl' => null, 'p' => null, 'turns' => [], 'grammar_cat' => 2],
            ],
            'duplicates.json' => [
                ['action' => 'merge', 'existing' => ['id' => '101abc', 'a' => 'مرحبا'], 'bot' => ['uid' => 'U-MERGE', 'a' => 'مرحبا'], 'new_id' => null,
                    'suggested_additions' => ['e' => ['مرحبا كيفك'], 'pl' => 'مرحبات', 'm_alternative' => 'درود']],
                ['action' => 'kept_separate', 'existing' => ['id' => '101abc', 'a' => 'مرحبا'], 'bot' => ['uid' => 'U-WORD', 'a' => 'بيت'], 'new_id' => '102new', 'suggested_additions' => []],
            ],
        ];
        if ($schema >= 2) { // schema 2 adds chapters.new.json
            $files['chapters.new.json'] = $chapters ?? [
                ['uid' => 'U-STORY', 'shelf' => 'books', 'book' => null, 'book_title' => 'قصة جديدة', 'book_title_fa' => 'داستان تازه',
                    'title' => 'الفصل الأول', 'title_fa' => 'فصل اول', 'paragraphs' => [['ar' => 'كان يا ما كان', 'fa' => 'یکی بود یکی نبود'], ['ar' => 'في بيت صغير', 'fa' => 'در خانه‌ای کوچک']]],
                ['uid' => 'U-CHAPTER', 'shelf' => 'books', 'book' => 'b1', 'book_title' => null, 'book_title_fa' => null,
                    'title' => 'فصل جديد', 'title_fa' => 'فصل تازه', 'paragraphs' => [['ar' => 'مرحبا', 'fa' => 'سلام']]],
            ];
        }
        $raw = array_map(fn ($data) => json_encode($data, JSON_UNESCAPED_UNICODE), $files);
        $manifest = ['schema_version' => $schema, 'note' => $note, 'checksums' => array_map(fn (string $json) => hash('sha256', $json), $raw)];
        if ($tamper) {
            $raw['items.new.json'] = str_replace('خانه', 'خونه', $raw['items.new.json']);
        }

        $reserved = $this->botExports[] = tempnam(sys_get_temp_dir(), 'inbox'); // removed after the test too
        $path = $reserved.'.zip';
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::CREATE);
        $zip->addFromString('manifest.json', json_encode($manifest, JSON_UNESCAPED_UNICODE));
        foreach ($raw as $name => $json) {
            $zip->addFromString($name, $json);
        }
        $zip->close();

        return $this->botExports[] = $path;
    }
}
