<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['public_id', 'lesson_id', 'kind', 'arabic', 'meaning', 'examples', 'plural', 'verb_pattern', 'rank'])]
class Item extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return ['examples' => 'array'];
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }
}
