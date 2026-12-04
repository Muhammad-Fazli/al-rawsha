<?php

namespace App\Services;

use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Active days and streaks on the fixed Asia/Tehran calendar (D-21, G1-07). */
class ActivityService
{
    public static function today(): string
    {
        return CarbonImmutable::now(config('learning.timezone'))->toDateString();
    }

    /** Consecutive active days ending today, or yesterday if today has no activity yet (store.js streak()). */
    public function streak(User $user): int
    {
        $days = DB::table('activity_days')->where('user_id', $user->id)
            ->where('day', '>=', CarbonImmutable::now(config('learning.timezone'))->subYears(2)->toDateString())
            ->pluck('day')->flip();

        $d = CarbonImmutable::now(config('learning.timezone'));
        if (! isset($days[$d->toDateString()])) {
            $d = $d->subDay();
        }
        $n = 0;
        while (isset($days[$d->toDateString()])) {
            $n++;
            $d = $d->subDay();
        }

        return $n;
    }

    public function isActiveToday(User $user): bool
    {
        return DB::table('activity_days')->where(['user_id' => $user->id, 'day' => self::today()])->exists();
    }
}
