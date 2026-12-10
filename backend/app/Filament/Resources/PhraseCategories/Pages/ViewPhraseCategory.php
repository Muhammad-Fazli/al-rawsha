<?php

namespace App\Filament\Resources\PhraseCategories\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\PhraseCategories\PhraseCategoryResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewPhraseCategory extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = PhraseCategoryResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all()];
    }
}
