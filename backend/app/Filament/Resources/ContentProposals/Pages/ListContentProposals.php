<?php

namespace App\Filament\Resources\ContentProposals\Pages;

use App\Filament\Resources\ContentProposals\ContentProposalResource;
use Filament\Resources\Pages\ListRecords;

class ListContentProposals extends ListRecords
{
    protected static string $resource = ContentProposalResource::class;
}
