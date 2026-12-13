<?php

namespace App\Enums;

/** Why points were awarded (`score_events.reason`); the once_key makes each award happen once. */
enum ScoreReason: string
{
    case Lesson = 'lesson';
    case Word = 'word';
    case Quiz = 'quiz';
    case ReviewRound = 'review_round';
    case PracticeRound = 'practice_round';

    public function points(): int
    {
        return (int) config("learning.points.{$this->value}");
    }

    /** The unique key of one award: "lesson:1-2", "word:abc123", "quiz:1-2", "round:{uuid}". */
    public function onceKey(string $subject): string
    {
        return match ($this) {
            self::ReviewRound, self::PracticeRound => "round:$subject",
            default => "{$this->value}:$subject",
        };
    }
}
