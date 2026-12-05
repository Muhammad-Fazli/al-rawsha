<?php

namespace App\Filament\Concerns;

use App\Services\Content\ContentPublisher;
use Illuminate\Database\Eloquent\Model;

/** For CreateRecord pages of publishable content: new rows start as drafts, with history (D-43). */
trait CreatesThroughPublisher
{
    protected function handleRecordCreation(array $data): Model
    {
        return app(ContentPublisher::class)->create($this->getModel(), $data, auth()->user(), $this->parentAttributes($data));
    }

    /** Override to pass keys that are not editable later, e.g. the level of a new lesson. */
    protected function parentAttributes(array $data): array
    {
        return [];
    }
}
