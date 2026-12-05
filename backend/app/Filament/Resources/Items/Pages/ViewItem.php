<?php

namespace App\Filament\Resources\Items\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\Items\ItemResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewItem extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = ItemResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all()];
    }
}
