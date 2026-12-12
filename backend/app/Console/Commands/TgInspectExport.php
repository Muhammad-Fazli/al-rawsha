<?php

namespace App\Console\Commands;

use App\Enums\MessageKind;
use App\Services\Telegram\ExportJsonReader;
use App\Services\Telegram\InvalidExportException;
use Illuminate\Console\Command;

/** Read-only look at a Telegram Desktop export. Writes nothing (storage is Phase 2). */
class TgInspectExport extends Command
{
    protected $signature = 'tg:inspect-export {file : result.json from Telegram Desktop} {--chat= : chat id, if the export holds several}';

    protected $description = 'Report what a Telegram Desktop export contains (dry run, no database writes)';

    public function handle(): int
    {
        try {
            $chat = $this->option('chat');
            $reader = ExportJsonReader::fromFile($this->argument('file'), $chat !== null ? (int) $chat : null);
        } catch (InvalidExportException $e) {
            $this->error($e->getMessage());

            return self::FAILURE;
        }

        $total = $withText = $arabic = $replies = $forwarded = 0;
        $kinds = [];
        $first = $last = null;
        foreach ($reader->messages() as $m) {
            $total++;
            $kinds[$m->kind->value] = ($kinds[$m->kind->value] ?? 0) + 1;
            $withText += $m->text !== '' ? 1 : 0;
            $arabic += preg_match('/\p{Arabic}/u', $m->text) ? 1 : 0;
            $replies += $m->replyTo !== null ? 1 : 0;
            $forwarded += $m->forwarded ? 1 : 0;
            $first = $first === null || $m->date < $first ? $m->date : $first;
            $last = $last === null || $m->date > $last ? $m->date : $last;
        }

        $this->info("{$reader->title()}  [{$reader->sourceKind()->value}, id {$reader->peerId()}]");
        $this->table(['metric', 'count'], [
            ['messages', $total],
            ['with text', $withText],
            ['containing Arabic script', $arabic],
            ['replies', $replies],
            ['forwarded', $forwarded],
            ['from', $first?->toDateString() ?? '-'],
            ['to', $last?->toDateString() ?? '-'],
        ]);
        $this->table(['kind', 'count'], collect(MessageKind::cases())->map(fn ($k) => [$k->value, $kinds[$k->value] ?? 0])->all());

        return self::SUCCESS;
    }
}
