<?php

namespace App\Filament\Resources\Shelves\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Shelves\ShelfResource;
use Filament\Resources\Pages\CreateRecord;

class CreateShelf extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = ShelfResource::class;

    /** The key is not editable later, so it travels as a parent key. */
    protected function parentAttributes(array $data): array
    {
        return ['slug' => $data['slug']];
    }
}
