<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['slug', 'title', 'icon', 'subtopics', 'position'])]
class Topic extends Model
{
    use HasFactory, Publishable;

    /** Ordered sub-topics [{slug, t}] (D-53). */
    protected function casts(): array
    {
        return ['subtopics' => 'array'];
    }

    /** `slug` is the topic's public key in the app. */
    protected const NON_EDITABLE = ['slug', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $topic) {
            $topic->position ??= (int) static::max('position') + 1;
        });
    }

    public function items(): HasMany
    {
        return $this->hasMany(Item::class);
    }
}
