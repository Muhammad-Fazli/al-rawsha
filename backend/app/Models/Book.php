<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A book of the Reading section (D-50). `people` lists character slugs; `cover` two colours. */
#[Fillable(['slug', 'shelf_id', 'title', 'title_fa', 'blurb', 'cover', 'people', 'position'])]
class Book extends Model
{
    use Publishable;

    protected const NON_EDITABLE = ['slug', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $row) {
            $row->position ??= (int) static::max('position') + 1;
        });
    }

    protected function casts(): array
    {
        return ['cover' => 'array', 'people' => 'array'];
    }

    public function shelf(): BelongsTo
    {
        return $this->belongsTo(Shelf::class);
    }

    public function chapters(): HasMany
    {
        return $this->hasMany(BookChapter::class)->orderBy('number');
    }
}
