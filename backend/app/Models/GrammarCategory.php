<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A grammar group (D-50). `number` is the value lesson_sections.grammar_cat holds. */
#[Fillable(['number', 'title', 'position'])]
class GrammarCategory extends Model
{
    use Publishable;

    protected const NON_EDITABLE = ['number', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $row) {
            $row->number ??= static::query()->exists() ? (int) static::max('number') + 1 : 0;
            $row->position ??= (int) static::max('position') + 1;
        });
    }

    /** Grammar notes in the lessons that belong to this group. */
    public function sections(): HasMany
    {
        return $this->hasMany(LessonSection::class, 'grammar_cat', 'number')->where('type', 'grammar');
    }
}
