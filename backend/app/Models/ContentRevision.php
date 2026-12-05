<?php

namespace App\Models;

use App\Enums\RevisionAction;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/** One entry of a content row's change history (D-43). Written only by the content services. */
#[Fillable(['action', 'changes', 'user_id'])]
class ContentRevision extends Model
{
    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['action' => RevisionAction::class, 'changes' => 'array'];
    }

    public function revisionable(): MorphTo
    {
        return $this->morphTo();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
