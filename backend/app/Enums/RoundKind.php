<?php

namespace App\Enums;

/** Whether a study round is a Leitner review of due cards or a practice round (D-34). */
enum RoundKind: string
{
    case Review = 'review';
    case Practice = 'practice';

    /** The score reason a finished round of this kind earns. */
    public function reason(): ScoreReason
    {
        return match ($this) {
            self::Review => ScoreReason::ReviewRound,
            self::Practice => ScoreReason::PracticeRound,
        };
    }

    /** Rounds of this kind that can score per Tehran day. */
    public function dailyCap(): int
    {
        return (int) config("learning.daily_round_cap.{$this->value}");
    }
}
