<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One graded review; client_event_id makes it idempotent. */
class SrsReview extends Model
{
    protected $table = 'srs_reviews';

    protected $guarded = [];

    public const UPDATED_AT = null;

    protected function casts(): array
    {
        return ['reviewed_at' => 'immutable_datetime', 'day' => 'date:Y-m-d'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }

    public function round(): BelongsTo
    {
        return $this->belongsTo(StudyRound::class);
    }
}
