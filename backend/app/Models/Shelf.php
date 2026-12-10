<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A shelf of the Reading section (D-50). */
#[Fillable(['slug', 'title', 'subtitle', 'position'])]
class Shelf extends Model
{
    use Publishable;

    protected const NON_EDITABLE = ['slug', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $row) {
            $row->position ??= (int) static::max('position') + 1;
        });
    }

    public function books(): HasMany
    {
        return $this->hasMany(Book::class)->orderBy('position');
    }
}
