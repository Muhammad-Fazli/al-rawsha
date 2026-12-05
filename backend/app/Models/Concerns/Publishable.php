<?php

namespace App\Models\Concerns;

use App\Enums\ContentStatus;
use App\Models\ContentDraft;
use App\Models\ContentRevision;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;

/**
 * Course content with a draft → publish lifecycle (D-43, D-44). Rows made in the panel start as
 * drafts; edits to a published row wait in a ContentDraft until published (App\Services\Content\ContentPublisher).
 */
trait Publishable
{
    public function initializePublishable(): void
    {
        $this->mergeCasts(['status' => ContentStatus::class]);
        $this->attributes['status'] ??= ContentStatus::Draft->value;
    }

    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where($this->qualifyColumn('status'), ContentStatus::Published->value);
    }

    public function isPublished(): bool
    {
        return $this->status === ContentStatus::Published;
    }

    public function draft(): MorphOne
    {
        return $this->morphOne(ContentDraft::class, 'draftable');
    }

    public function revisions(): MorphMany
    {
        return $this->morphMany(ContentRevision::class, 'revisionable')->latest('id');
    }

    /**
     * Attributes an admin may change through the panel (and so may sit in a draft).
     * Keys, status and order are managed by ContentPublisher and ContentReorderer only.
     *
     * @return list<string>
     */
    public function editableAttributes(): array
    {
        return array_values(array_diff($this->getFillable(), static::NON_EDITABLE));
    }

    /**
     * Attributes holding an uploaded file's path; the publisher deletes a file once nothing points to it.
     *
     * @return list<string>
     */
    public function fileAttributes(): array
    {
        return [];
    }
}
