<?php

namespace App\Filament\Concerns;

use App\Services\Content\ContentReorderer;

/**
 * For relation managers whose table is reorderable by `position` (D-44): drag-and-drop goes
 * through ContentReorderer, which checks the list, keeps positions unique and logs the change.
 */
trait ReordersThroughReorderer
{
    public function reorderTable(array $order, int|string|null $draggedRecordKey = null): void
    {
        if (! $this->getTable()->isReorderable()) {
            return;
        }

        app(ContentReorderer::class)->reorder($this->getOwnerRecord(), $this->getRelationshipName(), $order, auth()->user());
    }
}
