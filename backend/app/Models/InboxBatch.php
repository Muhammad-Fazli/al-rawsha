<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** One uploaded file of inbox entries (D-48). Written only by App\Services\Inbox\InboxService. */
class InboxBatch extends Model
{
    protected function casts(): array
    {
        return ['counts' => 'array'];
    }

    public function entries(): HasMany
    {
        return $this->hasMany(InboxEntry::class, 'batch_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
