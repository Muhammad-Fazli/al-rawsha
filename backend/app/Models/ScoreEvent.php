<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One row of the points ledger; once_key makes each award happen once (G1-07). */
class ScoreEvent extends Model
{
    protected $table = 'score_events';

    protected $guarded = [];

    public const UPDATED_AT = null;

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
