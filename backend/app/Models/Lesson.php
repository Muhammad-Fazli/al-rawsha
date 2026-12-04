<?php

namespace App\Models;

use App\Enums\LessonStep;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['level_id', 'number', 'title', 'intro', 'free_steps'])]
class Lesson extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return ['free_steps' => 'array'];
    }

    public function level(): BelongsTo
    {
        return $this->belongsTo(Level::class);
    }

    public function sections(): HasMany
    {
        return $this->hasMany(LessonSection::class)->orderBy('position');
    }

    public function items(): HasMany
    {
        return $this->hasMany(Item::class);
    }

    public function topics(): BelongsToMany
    {
        return $this->belongsToMany(Topic::class);
    }

    /** Public key used by the frontend and the API: "{level}-{number}". */
    public function key(): string
    {
        return $this->level->number.'-'.$this->number;
    }

    public function isFree(LessonStep $step): bool
    {
        return in_array($step->value, $this->free_steps ?? [], true);
    }

    /** Route binding by "{level}-{number}", e.g. /lessons/2-5. */
    public function resolveRouteBinding($value, $field = null): ?self
    {
        if (! preg_match('/^(\d{1,2})-(\d{1,2})$/', (string) $value, $m)) {
            return null;
        }

        return $this->newQuery()
            ->where('number', (int) $m[2])
            ->whereHas('level', fn ($q) => $q->where('number', (int) $m[1]))
            ->with('level')
            ->first();
    }
}
