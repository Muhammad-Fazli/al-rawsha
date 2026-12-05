<?php

namespace App\Models;

use App\Enums\InboxEntryKind;
use App\Enums\ReviewStatus;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * Content waiting for an admin (D-48). `payload` holds the values to write, in the shape of the
 * target columns:
 * - item: kind, arabic, meaning, examples, plural, verb_pattern (+ public_id proposed by the origin);
 *   `item_id` may point to a similar word already on the site;
 * - section: type, title, grammar_cat, body;
 * - merge: examples, plural, verb_pattern to add to the word `item_id`, and meaning_alternative.
 * Written only by App\Services\Inbox\InboxService.
 */
class InboxEntry extends Model
{
    protected function casts(): array
    {
        return [
            'kind' => InboxEntryKind::class,
            'status' => ReviewStatus::class,
            'payload' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    #[Scope]
    protected function pending(Builder $query): void
    {
        $query->where('status', ReviewStatus::Pending->value);
    }

    public function isPending(): bool
    {
        return $this->status === ReviewStatus::Pending;
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(InboxBatch::class, 'batch_id');
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    /** The word to merge into, or a similar word the origin found. */
    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    /** What an approval created or changed. */
    public function result(): MorphTo
    {
        return $this->morphTo();
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }
}
