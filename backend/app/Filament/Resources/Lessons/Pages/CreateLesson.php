<?php

namespace App\Filament\Resources\Lessons\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Lessons\LessonResource;
use Filament\Resources\Pages\CreateRecord;

class CreateLesson extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = LessonResource::class;

    /** The level is not editable later, so it travels as a parent key rather than as form data. */
    protected function parentAttributes(array $data): array
    {
        return ['level_id' => $data['level_id']];
    }
}
