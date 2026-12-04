<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/** Iranian provinces and cities for the profile (D-38). Insert-only, like content:import. */
class ImportPlaces extends Command
{
    protected $signature = 'places:import {--file= : JSON file (default: iran-places.json in config content.source)}';

    protected $description = 'Import Iranian provinces and cities (insert-only; never updates or deletes)';

    public function handle(): int
    {
        $file = $this->option('file') ?: rtrim(config('content.source'), '/\\').'/iran-places.json';
        if (! is_file($file)) {
            $this->error("File not found: {$file}");

            return self::FAILURE;
        }
        $places = json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
        $now = now();

        [$provinces, $cities] = DB::transaction(function () use ($places, $now) {
            $provinces = DB::table('provinces')->insertOrIgnore(
                array_map(fn ($p) => ['name' => $p['p'], 'created_at' => $now, 'updated_at' => $now], $places),
            );
            $ids = DB::table('provinces')->pluck('id', 'name');
            $rows = [];
            foreach ($places as $p) {
                foreach ($p['c'] as $c) {
                    $rows[] = ['province_id' => $ids[$p['p']], 'code' => $c['id'], 'name' => $c['n'], 'created_at' => $now, 'updated_at' => $now];
                }
            }
            $cities = 0;
            foreach (array_chunk($rows, 500) as $chunk) {
                $cities += DB::table('cities')->insertOrIgnore($chunk);
            }

            return [$provinces, $cities];
        });

        $this->info("Inserted {$provinces} provinces and {$cities} cities from {$file}");

        return self::SUCCESS;
    }
}
