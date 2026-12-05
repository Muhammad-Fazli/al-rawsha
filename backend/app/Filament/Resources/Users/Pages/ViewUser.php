<?php

namespace App\Filament\Resources\Users\Pages;

use App\Filament\Resources\Users\Actions\SubscriptionActions;
use App\Filament\Resources\Users\RelationManagers\SubscriptionsRelationManager;
use App\Filament\Resources\Users\UserResource;
use Filament\Resources\Pages\ViewRecord;
use Livewire\Attributes\On;

class ViewUser extends ViewRecord
{
    protected static string $resource = UserResource::class;

    /** Reloads the record so the subscription figures and the revoke button follow a grant or revoke. */
    #[On(SubscriptionsRelationManager::CHANGED_EVENT)]
    public function reloadRecord(): void
    {
        $this->record = $this->resolveRecord($this->getRecord()->getKey());
    }

    protected function getHeaderActions(): array
    {
        return [SubscriptionActions::grant(), SubscriptionActions::revoke()];
    }
}
