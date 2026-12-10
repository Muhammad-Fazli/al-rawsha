<?php

namespace App\Filament\Resources\PhraseCategories\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\PhraseCategories\PhraseCategoryResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditPhraseCategory extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = PhraseCategoryResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all()];
    }
}
