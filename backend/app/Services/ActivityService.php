<?php

namespace App\Services;

use App\Models\ActivityDay;
use App\Models\User;
use Carbon\CarbonImmutable;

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
        $days = ActivityDay::where('user_id', $user->id)
            ->where('day', '>=', CarbonImmutable::now(config('learning.timezone'))->subYears((int) config('learning.streak_lookback_years'))->toDateString())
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

    /** Count `$day` (default: today) as an active day for the user; once is enough. */
    public function markActive(int $userId, ?string $day = null): void
    {
        ActivityDay::insertOrIgnore(['user_id' => $userId, 'day' => $day ?? self::today(), 'reviews' => 0]);
    }

    /** A Leitner review happened on `$day`: the day is active and its review count goes up. */
    public function recordReview(int $userId, string $day): void
    {
        $this->markActive($userId, $day);
        ActivityDay::query()->toBase()->where(['user_id' => $userId, 'day' => $day])->increment('reviews');
    }

    public function isActiveToday(User $user): bool
    {
        return ActivityDay::where(['user_id' => $user->id, 'day' => self::today()])->exists();
    }
}
