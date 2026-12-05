<?php

namespace App\Models;

use DateTimeInterface;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One period of access (API.md §1.4). Active ⇔ starts_at ≤ now < ends_at. Rows are written only by
 * App\Services\SubscriptionService; revoking shortens ends_at and keeps the row.
 */
class Subscription extends Model
{
    protected function casts(): array
    {
        return [
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    #[Scope]
    protected function activeAt(Builder $query, ?DateTimeInterface $moment = null): void
    {
        $moment ??= now();
        $query->where('starts_at', '<=', $moment)->where('ends_at', '>', $moment);
    }

    /** Active now or starting later (a queued extension). */
    #[Scope]
    protected function notEnded(Builder $query): void
    {
        $query->where('ends_at', '>', now());
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function grantedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'granted_by');
    }

    public function revokedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by');
    }
}
