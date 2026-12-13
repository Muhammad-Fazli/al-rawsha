<?php

namespace App\Services\Concerns;

use Illuminate\Support\Facades\DB;

/**
 * The write step every importer shares: insert the missing rows, or also overwrite the given
 * columns of existing ones (update, sync). The class needs an `ImportMode $mode` property.
 */
trait WritesImportRows
{
    /**
     * @param  list<string>  $keys  the natural key columns
     * @param  list<string>  $updatable  columns overwritten when the mode overwrites
     */
    private function write(string $table, array $rows, array $keys, array $updatable): int
    {
        $now = now();
        $rows = array_map(fn ($r) => $r + ['created_at' => $now, 'updated_at' => $now], $rows);
        $total = 0;
        foreach (array_chunk($rows, 500) as $chunk) {
            $total += $this->mode->overwrites()
                ? DB::table($table)->upsert($chunk, $keys, [...$updatable, 'updated_at'])
                : DB::table($table)->insertOrIgnore($chunk);
        }

        return $total;
    }
}
