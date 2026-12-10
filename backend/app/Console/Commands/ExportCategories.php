<?php

namespace App\Console\Commands;

use App\Services\Content\CategoryExport;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;

class ExportCategories extends Command
{
    protected $signature = 'content:categories
        {--path= : Where to write the file (default: config content.categories_export)}';

    protected $description = 'Write every app category (no words) to one JSON file for the collector bot (D-50)';

    public function handle(CategoryExport $export): int
    {
        $path = $this->option('path') ?: config('content.categories_export');
        File::ensureDirectoryExists(dirname($path));
        File::put($path, $export->toJson());
        $this->info("Categories written to {$path}");

        return self::SUCCESS;
    }
}
