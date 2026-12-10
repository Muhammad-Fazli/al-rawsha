<?php

namespace App\Filament\Resources\GrammarCategories\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\GrammarCategories\GrammarCategoryResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditGrammarCategory extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = GrammarCategoryResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all()];
    }
}
