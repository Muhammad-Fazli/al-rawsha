<?php

namespace App\Filament\Resources\Items\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\Items\ItemResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditItem extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = ItemResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all()];
    }
}
