<?php

namespace Tests\Feature\Me;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ImportPlacesTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_real_place_list_imports_once_and_never_duplicates(): void
    {
        $file = base_path('../src/data/iran-places.json');

        $this->artisan('places:import', ['--file' => $file])
            ->expectsOutputToContain('Inserted 31 provinces and 1242 cities')->assertSuccessful();
        $this->artisan('places:import', ['--file' => $file])
            ->expectsOutputToContain('Inserted 0 provinces and 0 cities')->assertSuccessful();

        $this->assertDatabaseCount('provinces', 31);
        $this->assertDatabaseCount('cities', 1242);
        $this->assertDatabaseHas('cities', ['name' => 'شیراز']);
    }

    public function test_a_missing_file_fails_cleanly(): void
    {
        $this->artisan('places:import', ['--file' => 'nope.json'])->assertFailed();
    }
}
