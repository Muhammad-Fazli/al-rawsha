<?php

namespace App\Models;

use App\Enums\WordRole;
use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

#[Fillable(['public_id', 'lesson_id', 'level_id', 'topic_id', 'phrase_category_id', 'kind', 'role', 'arabic', 'meaning', 'examples', 'example_translations', 'plural', 'verb_pattern', 'image_path', 'rank', 'position'])]
class Item extends Model
{
    use HasFactory, Publishable;

    /** `public_id` is the key learners' saved words and cards point to; rank is the frequency order. */
    protected const NON_EDITABLE = ['public_id', 'rank', 'position'];

    /** Length of a generated `public_id`; requests accept ids up to PUBLIC_ID_MAX_LENGTH (older ones are longer). */
    public const PUBLIC_ID_LENGTH = 9;

    public const PUBLIC_ID_MAX_LENGTH = 16;

    protected static function booted(): void
    {
        static::creating(function (self $item) {
            $item->public_id ??= static::newPublicId();
            $item->rank ??= (int) static::max('rank') + 1;
            $item->position ??= (int) static::where('lesson_id', $item->lesson_id)->max('position') + 1;
        });

        // A lesson word has the lesson's level; `level_id` is only for words without a lesson (D-52).
        static::saving(function (self $item) {
            if ($item->lesson_id !== null) {
                $item->level_id = null;
            }
        });
    }

    private static function newPublicId(): string
    {
        do {
            $id = Str::lower(Str::random(self::PUBLIC_ID_LENGTH));
        } while (static::where('public_id', $id)->exists());

        return $id;
    }

    public function fileAttributes(): array
    {
        return ['image_path'];
    }

    protected function casts(): array
    {
        return ['examples' => 'array', 'example_translations' => 'array', 'role' => WordRole::class];
    }

    /** Public URL of the card picture, or null. */
    protected function imageUrl(): Attribute
    {
        return Attribute::get(fn () => $this->image_path
            ? Storage::disk(config('content.images.disk'))->url($this->image_path)
            : null);
    }

    public function getRouteKeyName(): string
    {
        return 'public_id';
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    /** Only set for a word without a lesson; otherwise the level is the lesson's. */
    public function level(): BelongsTo
    {
        return $this->belongsTo(Level::class);
    }

    public function topic(): BelongsTo
    {
        return $this->belongsTo(Topic::class);
    }

    public function phraseCategory(): BelongsTo
    {
        return $this->belongsTo(PhraseCategory::class);
    }
}
