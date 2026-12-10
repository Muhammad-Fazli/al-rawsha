<?php

namespace App\Filament\Resources\GrammarCategories\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\GrammarCategories\GrammarCategoryResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewGrammarCategory extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = GrammarCategoryResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all()];
    }
}
