<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Where a learner is in a lesson and whether it is done. */
class LessonProgress extends Model
{
    protected $table = 'lesson_progress';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['last_opened_at' => 'immutable_datetime', 'completed_at' => 'immutable_datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }
}
