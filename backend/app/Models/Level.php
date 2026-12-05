<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['number', 'title', 'intro'])]
class Level extends Model
{
    use HasFactory, Publishable;

    /** `number` is the level's public key; a new level takes the next free one. */
    protected const NON_EDITABLE = ['number'];

    protected static function booted(): void
    {
        static::creating(function (self $level) {
            $level->number ??= (int) static::max('number') + 1;
        });
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class)->orderBy('position');
    }
}
