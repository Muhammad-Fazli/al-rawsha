<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A review or practice round, created by its first review (D-34). */
class StudyRound extends Model
{
    protected $table = 'study_rounds';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['finished_at' => 'immutable_datetime'];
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
