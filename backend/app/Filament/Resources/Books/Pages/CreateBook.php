<?php

namespace App\Filament\Resources\Books\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Books\BookResource;
use Filament\Resources\Pages\CreateRecord;

class CreateBook extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = BookResource::class;

    /** The key is not editable later, so it travels as a parent key. */
    protected function parentAttributes(array $data): array
    {
        return ['slug' => $data['slug']];
    }
}
