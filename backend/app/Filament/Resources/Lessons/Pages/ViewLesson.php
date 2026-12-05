<?php

namespace App\Filament\Resources\Lessons\Pages;

use App\Filament\Actions\ContentActions;
use App\Filament\Concerns\ShowsPendingDraft;
use App\Filament\Resources\Lessons\LessonResource;
use Filament\Actions\EditAction;
use Filament\Resources\Pages\ViewRecord;

class ViewLesson extends ViewRecord
{
    use ShowsPendingDraft;

    protected static string $resource = LessonResource::class;

    protected function getHeaderActions(): array
    {
        return [EditAction::make(), ...ContentActions::all(), ContentActions::publishLesson()];
    }
}
