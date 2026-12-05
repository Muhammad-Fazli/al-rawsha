<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/** A pending edit of a published content row; becomes live only when published (D-43). */
#[Fillable(['payload', 'user_id'])]
class ContentDraft extends Model
{
    protected function casts(): array
    {
        return ['payload' => 'array'];
    }

    public function draftable(): MorphTo
    {
        return $this->morphTo();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
