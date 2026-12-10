<?php

namespace App\Filament\Resources\Characters\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Characters\CharacterResource;
use Filament\Resources\Pages\CreateRecord;

class CreateCharacter extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = CharacterResource::class;

    /** The key is not editable later, so it travels as a parent key. */
    protected function parentAttributes(array $data): array
    {
        return ['slug' => $data['slug']];
    }
}
