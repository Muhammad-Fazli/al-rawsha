<?php

namespace App\Filament\Resources\Characters\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\Characters\CharacterResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewCharacter extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = CharacterResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all()];
    }
}
