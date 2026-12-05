<?php

namespace App\Filament\Resources\Levels\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\Levels\LevelResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewLevel extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = LevelResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all()];
    }
}
