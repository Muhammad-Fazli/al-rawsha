<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** «اخیراً دیده شده»: the last words a learner opened. */
class RecentItem extends Model
{
    protected $table = 'recent_items';

    protected $guarded = [];

    public $timestamps = false;

    /** No `id`: the row is the (user, …) pair, so change it with query updates, never save(). */
    public $incrementing = false;

    protected $primaryKey = null;

    protected function casts(): array
    {
        return ['viewed_at' => 'immutable_datetime'];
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
