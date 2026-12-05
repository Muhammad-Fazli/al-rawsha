<?php

namespace App\Filament\Support;

use App\Services\Analytics\AnalyticsPeriod;
use Carbon\CarbonImmutable;

/** Persian labels of the analytics dashboard: periods and chart days. */
final class AnalyticsLabels
{
    /** "30 روز اخیر" */
    public static function period(AnalyticsPeriod|int $period): string
    {
        return (($period instanceof AnalyticsPeriod) ? $period->length : $period).' روز اخیر';
    }

    /** @return array<int, string> period length => label, for the period selector */
    public static function periodOptions(): array
    {
        return collect(AnalyticsPeriod::lengths())
            ->mapWithKeys(fn (int $length) => [$length => self::period($length)])
            ->all();
    }

    /** A "Y-m-d" Tehran day as a short Shamsi date, e.g. "09/15". */
    public static function day(string $day): string
    {
        return Format::moment(CarbonImmutable::parse($day, config('learning.timezone')), 'MM/dd');
    }
}
