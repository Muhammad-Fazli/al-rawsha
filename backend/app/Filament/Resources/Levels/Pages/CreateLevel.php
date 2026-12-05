<?php

namespace App\Filament\Resources\Levels\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Levels\LevelResource;
use Filament\Resources\Pages\CreateRecord;

class CreateLevel extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = LevelResource::class;
}
