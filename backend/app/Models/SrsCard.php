<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A learner's Leitner card for one item (API.md §3.5). */
class SrsCard extends Model
{
    protected $table = 'srs_cards';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['due_at' => 'immutable_datetime', 'learned_at' => 'immutable_datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
