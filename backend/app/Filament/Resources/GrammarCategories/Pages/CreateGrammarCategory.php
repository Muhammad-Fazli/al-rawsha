<?php

namespace App\Filament\Resources\GrammarCategories\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\GrammarCategories\GrammarCategoryResource;
use Filament\Resources\Pages\CreateRecord;

class CreateGrammarCategory extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = GrammarCategoryResource::class;

    /** The key is not editable later, so it travels as a parent key. */
    protected function parentAttributes(array $data): array
    {
        return ['number' => $data['number']];
    }
}
