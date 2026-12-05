<?php

namespace App\Filament\Resources\InboxEntries\Pages;

use App\Filament\Resources\InboxEntries\Actions\InboxActions;
use App\Filament\Resources\InboxEntries\InboxEntryResource;
use Filament\Resources\Pages\ListRecords;

class ListInboxEntries extends ListRecords
{
    protected static string $resource = InboxEntryResource::class;

    protected function getHeaderActions(): array
    {
        return [InboxActions::import()];
    }
}
