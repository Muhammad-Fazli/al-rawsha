<?php

namespace App\Filament\Resources\InboxEntries\Pages;

use App\Filament\Resources\InboxEntries\Actions\InboxActions;
use App\Filament\Resources\InboxEntries\InboxEntryResource;
use Filament\Resources\Pages\ViewRecord;

class ViewInboxEntry extends ViewRecord
{
    protected static string $resource = InboxEntryResource::class;

    protected function getHeaderActions(): array
    {
        return [InboxActions::approve(), InboxActions::reject()];
    }
}
