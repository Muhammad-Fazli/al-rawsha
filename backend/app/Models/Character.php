<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

/**
 * A person in lesson dialogues and books (D-50). `look` holds the avatar drawing values
 * (bg, skin, hair, style, top, glasses, collar); `photo` an app-relative image path.
 */
#[Fillable(['slug', 'name', 'name_is_arabic', 'look', 'photo', 'photo_position', 'position'])]
class Character extends Model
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
        return ['look' => 'array', 'name_is_arabic' => 'boolean'];
    }
}
