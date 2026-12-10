<?php

namespace App\Filament\Resources\Shelves\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\Shelves\ShelfResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditShelf extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = ShelfResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all()];
    }
}
