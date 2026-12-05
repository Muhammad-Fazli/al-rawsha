<?php

namespace App\Filament\Resources\Lessons\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\EditsThroughPublisher;
use App\Filament\Resources\Lessons\LessonResource;
use Filament\Actions\ViewAction;
use Filament\Resources\Pages\EditRecord;

class EditLesson extends EditRecord
{
    use EditsThroughPublisher;

    protected static string $resource = LessonResource::class;

    protected function getHeaderActions(): array
    {
        return [ViewAction::make(), ...ContentActions::all(), ContentActions::publishLesson()];
    }
}
