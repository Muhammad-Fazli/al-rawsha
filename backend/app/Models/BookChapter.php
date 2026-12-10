<?php

namespace App\Models;

use App\Models\Concerns\Publishable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** One chapter of a book: the question, the people's answers, its words and its quiz (D-50). */
#[Fillable(['book_id', 'number', 'title', 'title_fa', 'answers', 'words', 'quiz', 'paragraphs'])]
class BookChapter extends Model
{
    use Publishable;

    protected const NON_EDITABLE = ['book_id', 'number'];

    protected static function booted(): void
    {
        static::creating(function (self $row) {
            $row->number ??= (int) static::where('book_id', $row->book_id)->max('number') + 1;
        });
    }

    protected function casts(): array
    {
        return ['answers' => 'array', 'words' => 'array', 'quiz' => 'array', 'paragraphs' => 'array'];
    }

    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class);
    }
}
