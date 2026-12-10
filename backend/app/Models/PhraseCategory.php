<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A group of idioms and sentences in the app's phrases section (D-50). `slug` is its public key. */
#[Fillable(['slug', 'title', 'position'])]
class PhraseCategory extends Model
{
    use Publishable;

    protected const NON_EDITABLE = ['slug', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $row) {
            $row->position ??= (int) static::max('position') + 1;
        });
    }

    public function items(): HasMany
    {
        return $this->hasMany(Item::class);
    }
}
