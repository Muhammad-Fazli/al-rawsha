<?php

namespace App\Models;

use App\Enums\ProposalKind;
use App\Enums\ProposalStatus;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/**
 * A native's proposed correction (D-45). `original` holds the values the native saw, `proposed` the
 * new ones: for an edit, attribute => value; for a reorder, ['items' => [ids in order]].
 * Created and resolved only through App\Services\Content\ProposalService.
 */
#[Fillable(['kind', 'original', 'proposed', 'note', 'user_id'])]
class ContentProposal extends Model
{
    protected function casts(): array
    {
        return [
            'kind' => ProposalKind::class,
            'status' => ProposalStatus::class,
            'original' => 'array',
            'proposed' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    #[Scope]
    protected function pending(Builder $query): void
    {
        $query->where('status', ProposalStatus::Pending->value);
    }

    public function isPending(): bool
    {
        return $this->status === ProposalStatus::Pending;
    }

    public function proposable(): MorphTo
    {
        return $this->morphTo();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewer_id');
    }
}
