<?php

namespace App\Filament\Resources\Shelves\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\Shelves\ShelfResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewShelf extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = ShelfResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all()];
    }
}
