<?php

namespace App\Filament\Resources\Items\Pages;

use App\Filament\Concerns\CreatesThroughPublisher;
use App\Filament\Resources\Items\ItemResource;
use Filament\Resources\Pages\CreateRecord;

class CreateItem extends CreateRecord
{
    use CreatesThroughPublisher;

    protected static string $resource = ItemResource::class;
}
