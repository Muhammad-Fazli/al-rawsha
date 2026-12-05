<?php

namespace App\Filament\Concerns;

use App\Services\Content\ContentPublisher;
use Illuminate\Database\Eloquent\Model;

/**
 * For EditRecord pages of publishable content (D-43): the form shows the pending draft,
 * and saving a published row stores a draft instead of changing what learners see.
 */
trait EditsThroughPublisher
{
    protected function mutateFormDataBeforeFill(array $data): array
    {
        return app(ContentPublisher::class)->formData($this->getRecord());
    }

    protected function handleRecordUpdate(Model $record, array $data): Model
    {
        return app(ContentPublisher::class)->save($record, $data, auth()->user());
    }
}
