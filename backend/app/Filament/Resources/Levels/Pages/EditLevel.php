<?php

namespace App\Filament\Resources\Levels\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\Levels\LevelResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditLevel extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = LevelResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all()];
    }
}
