<?php

namespace App\Console\Commands;

use App\Services\ContentImporter;
use Illuminate\Console\Command;

class ImportContent extends Command
{
    protected $signature = 'content:import
        {--path= : Folder with meta.json, items.json, topics.json and lessons/ (default: config content.source)}
        {--update : Also refresh text of existing rows (local/testing only; never touches free_steps, never deletes)}';

    protected $description = 'Import levels, lessons, sections, items and topics from the frontend JSON (insert-only by default)';

    public function handle(ContentImporter $importer): int
    {
        $update = (bool) $this->option('update');
        if ($update && ! app()->environment('local', 'testing')) {
            $this->error('--update is only allowed in the local or testing environment (G1-06).');

            return self::FAILURE;
        }

        $path = $this->option('path') ?: config('content.source');
        $this->info(($update ? 'Updating' : 'Importing new content').' from '.$path);

        $counts = $importer->import($path, $update);

        $this->table(['table', $update ? 'affected' : 'inserted'], collect($counts)->map(fn ($n, $t) => [$t, $n])->values());

        return self::SUCCESS;
    }
}
