<?php

namespace App\Filament\Resources\GrammarCategories\Pages;

use App\Filament\Resources\GrammarCategories\GrammarCategoryResource;
use Filament\Actions\CreateAction;
use Filament\Resources\Pages\ListRecords;

class ListGrammarCategories extends ListRecords
{
    protected static string $resource = GrammarCategoryResource::class;

    protected function getHeaderActions(): array
    {
        return [
            CreateAction::make(),
        ];
    }
}
