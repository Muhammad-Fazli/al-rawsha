<?php

namespace App\Console\Commands;

use App\Enums\ImportMode;
use App\Services\ContentImporter;
use Illuminate\Console\Command;

class ImportContent extends Command
{
    protected $signature = 'content:import
        {--path= : Folder with meta.json, items.json, topics.json and lessons/ (default: config content.source)}
        {--update : Also refresh text of existing rows (local/testing only; never touches free_steps, never deletes)}
        {--sync : Make the course match the files: also move words, hide removed words and sections, replace topic links (local/testing only)}';

    protected $description = 'Import levels, lessons, sections, items and topics from the frontend JSON (insert-only by default)';

    public function handle(ContentImporter $importer): int
    {
        if ($this->option('update') && $this->option('sync')) {
            $this->error('Use either --update or --sync, not both.');

            return self::FAILURE;
        }

        $mode = match (true) {
            (bool) $this->option('sync') => ImportMode::Sync,
            (bool) $this->option('update') => ImportMode::Update,
            default => ImportMode::Insert,
        };
        // Overwriting from the files would undo edits made in the admin panel (G1-06).
        if ($mode->overwrites() && ! app()->environment('local', 'testing')) {
            $this->error("--{$mode->value} is only allowed in the local or testing environment (G1-06).");

            return self::FAILURE;
        }

        $path = $this->option('path') ?: config('content.source');
        $this->info("Importing ({$mode->value}) from {$path}");

        $counts = $importer->import($path, $mode);

        $this->table(['table', $mode->overwrites() ? 'affected' : 'inserted'], collect($counts)->map(fn ($n, $t) => [$t, $n])->values());

        return self::SUCCESS;
    }
}
