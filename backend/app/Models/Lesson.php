<?php

namespace App\Models;

use App\Enums\LessonStep;
use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Validation\ValidationException;

#[Fillable(['level_id', 'number', 'position', 'title', 'intro', 'free_steps'])]
class Lesson extends Model
{
    use HasFactory, Publishable;

    /**
     * `number` is the stable public key ("{level}-{number}") that progress and links use;
     * the order learners see is `position`, which only ContentReorderer changes (D-44).
     */
    protected const NON_EDITABLE = ['level_id', 'number', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $lesson) {
            $siblings = static::where('level_id', $lesson->level_id);
            $lesson->number ??= (int) $siblings->clone()->max('number') + 1;
            $lesson->position ??= (int) $siblings->clone()->max('position') + 1;
            $lesson->free_steps ??= LessonStep::defaultFree($lesson->number);
        });
    }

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

    /** Public key used by the frontend and the API: "{level}-{number}". */
    public function key(): string
    {
        return $this->level->number.'-'.$this->number;
    }

    public function isFree(LessonStep $step): bool
    {
        return in_array($step->value, $this->free_steps ?? [], true);
    }

    /** The published lesson with this "{level}-{number}" key, or a 422 on `$field` (for keys that come from a request body). */
    public static function fromKeyOrFail(string $key, string $field = 'lesson'): self
    {
        return (new self)->resolveRouteBinding($key)
            ?? throw ValidationException::withMessages([$field => 'این درس پیدا نشد.']);
    }

    /** API route binding by "{level}-{number}", e.g. /lessons/2-5. Only published lessons exist for the app. */
    public function resolveRouteBinding($value, $field = null): ?self
    {
        if (! preg_match('/^(\d{1,2})-(\d{1,2})$/', (string) $value, $m)) {
            return null;
        }

        return $this->newQuery()
            ->published()
            ->where('number', (int) $m[2])
            ->whereHas('level', fn ($q) => $q->where('number', (int) $m[1]))
            ->with('level')
            ->first();
    }
}
