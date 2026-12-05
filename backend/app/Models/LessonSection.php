<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use App\Support\GrammarHtml;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['lesson_id', 'position', 'type', 'title', 'grammar_cat', 'body'])]
class LessonSection extends Model
{
    use HasFactory, Publishable;

    public const TYPES = ['dialogue', 'grammar', 'passage'];

    protected const NON_EDITABLE = ['lesson_id', 'position'];

    protected static function booted(): void
    {
        static::creating(function (self $section) {
            $section->position ??= (int) static::where('lesson_id', $section->lesson_id)->max('position') + 1;
        });

        // G2-05: grammar HTML typed in the panel is cleaned against an allowlist before it is stored.
        static::saving(function (self $section) {
            $body = $section->body;
            if ($section->type === 'grammar' && isset($body['html'])) {
                $body['html'] = GrammarHtml::clean((string) $body['html']);
                $section->body = $body;
            }
        });
    }

    protected function casts(): array
    {
        return ['body' => 'array'];
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }
}
