<?php

namespace App\Filament\Resources\ContentProposals\Pages;

use App\Filament\Actions\ProposalActions;
use App\Filament\Resources\ContentProposals\ContentProposalResource;
use Filament\Resources\Pages\ViewRecord;

class ViewContentProposal extends ViewRecord
{
    protected static string $resource = ContentProposalResource::class;

    protected function getHeaderActions(): array
    {
        return [ProposalActions::approve(), ProposalActions::reject()];
    }
}
