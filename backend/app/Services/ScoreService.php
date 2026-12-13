<?php

namespace App\Services;

use App\Enums\ScoreReason;
use App\Models\ScoreEvent;
use App\Models\User;

/** The points ledger (G1-07): every award is a score_events row with a unique once_key. */
class ScoreService
{
    /**
     * Award points once per once_key (the reason plus `$subject`: a lesson key, a word id, a round uuid).
     * Returns the points actually added (0 if already awarded).
     */
    public function award(User $user, ScoreReason $reason, string $subject, ?string $day = null): int
    {
        $points = $reason->points();
        $inserted = ScoreEvent::insertOrIgnore([
            'user_id' => $user->id,
            'reason' => $reason->value,
            'points' => $points,
            'once_key' => $reason->onceKey($subject),
            'day' => $day ?? ActivityService::today(),
            'created_at' => now(),
        ]);

        return $inserted ? $points : 0;
    }

    public function total(User $user): int
    {
        return (int) ScoreEvent::where('user_id', $user->id)->sum('points');
    }

    /** Growth stage number (1-based), same thresholds as the frontend's STAGES. */
    public static function stage(int $total): int
    {
        $stage = 0;
        foreach (config('learning.stages') as $min) {
            if ($total >= $min) {
                $stage++;
            }
        }

        return max(1, $stage);
    }
}
