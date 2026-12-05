<?php

namespace App\Filament\Concerns;

use App\Services\Content\ContentPublisher;

/** For ViewRecord pages of publishable content: the read-only form shows the pending draft over the live row. */
trait ShowsPendingDraft
{
    protected function mutateFormDataBeforeFill(array $data): array
    {
        return app(ContentPublisher::class)->formData($this->getRecord());
    }
}
