<?php

namespace App\Filament\Resources\Topics\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Topics\TopicResource;
use Filament\Resources\Pages\CreateRecord;

class CreateTopic extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = TopicResource::class;
}
