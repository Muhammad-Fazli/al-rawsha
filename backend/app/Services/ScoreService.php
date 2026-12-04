<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

/** The points ledger (G1-07): every award is a score_events row with a unique once_key. */
class ScoreService
{
    /** Award points once per once_key. Returns the points actually added (0 if already awarded). */
    public function award(User $user, string $reason, string $onceKey, ?string $day = null): int
    {
        $points = config("learning.points.$reason");
        $inserted = DB::table('score_events')->insertOrIgnore([
            'user_id' => $user->id,
            'reason' => $reason,
            'points' => $points,
            'once_key' => $onceKey,
            'day' => $day ?? ActivityService::today(),
            'created_at' => now(),
        ]);

        return $inserted ? $points : 0;
    }

    public function total(User $user): int
    {
        return (int) DB::table('score_events')->where('user_id', $user->id)->sum('points');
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
