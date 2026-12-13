<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** «کلمات من» (D-01): an item the learner saved. */
class SavedItem extends Model
{
    protected $table = 'saved_items';

    protected $guarded = [];

    public const UPDATED_AT = null;

    /** No `id`: the row is the (user, …) pair, so change it with query updates, never save(). */
    public $incrementing = false;

    protected $primaryKey = null;

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function item(): BelongsTo
    {
        return $this->belongsTo(Item::class);
    }
}
