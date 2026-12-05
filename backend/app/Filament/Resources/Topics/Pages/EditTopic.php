<?php

namespace App\Filament\Resources\Topics\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\Topics\TopicResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditTopic extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = TopicResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all()];
    }
}
