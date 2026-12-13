<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A day (Tehran calendar) on which the learner was active, with its review count. */
class ActivityDay extends Model
{
    protected $table = 'activity_days';

    protected $guarded = [];

    public $timestamps = false;

    /** No `id`: the row is the (user, …) pair, so change it with query updates, never save(). */
    public $incrementing = false;

    protected $primaryKey = null;

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
