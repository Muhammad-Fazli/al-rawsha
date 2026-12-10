<?php

namespace App\Filament\Resources\PhraseCategories\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\PhraseCategories\PhraseCategoryResource;
use Filament\Resources\Pages\CreateRecord;

class CreatePhraseCategory extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = PhraseCategoryResource::class;

    /** The key is not editable later, so it travels as a parent key. */
    protected function parentAttributes(array $data): array
    {
        return ['slug' => $data['slug']];
    }
}
