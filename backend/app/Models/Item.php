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

#[Fillable(['public_id', 'lesson_id', 'phrase_category_id', 'kind', 'role', 'arabic', 'meaning', 'examples', 'plural', 'verb_pattern', 'image_path', 'rank', 'position'])]
class Item extends Model
{
    use HasFactory, Publishable;

    public const KINDS = ['word', 'idiom', 'sentence', 'verb'];

    /** `public_id` is the key learners' saved words and cards point to; rank is the frequency order. */
    protected const NON_EDITABLE = ['public_id', 'rank', 'position'];

    private const PUBLIC_ID_LENGTH = 9;

    protected static function booted(): void
    {
        static::creating(function (self $item) {
            $item->public_id ??= static::newPublicId();
            $item->rank ??= (int) static::max('rank') + 1;
            $item->position ??= (int) static::where('lesson_id', $item->lesson_id)->max('position') + 1;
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
        return ['examples' => 'array', 'role' => WordRole::class];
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

    public function phraseCategory(): BelongsTo
    {
        return $this->belongsTo(PhraseCategory::class);
    }
}
