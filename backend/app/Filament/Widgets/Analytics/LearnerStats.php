<?php

namespace App\Filament\Widgets\Analytics;

use App\Filament\Concerns\ReadsAnalytics;
use App\Filament\Support\AnalyticsLabels;
use App\Services\Analytics\LearnerAnalytics;
use Filament\Widgets\StatsOverviewWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;

/** Headline figures: signups and reviews in the period, the rest as of now. */
class LearnerStats extends StatsOverviewWidget
{
    use ReadsAnalytics;

    private const AS_OF_NOW = 'تا همین لحظه';

    protected function getStats(): array
    {
        $period = $this->period();
        $summary = $this->analytics()->summary($period);
        $inPeriod = 'در '.AnalyticsLabels::period($period);

        return [
            Stat::make('کاربران جدید', $summary['new_learners'])->description($inPeriod),
            ...collect(LearnerAnalytics::ACTIVE_WINDOWS)->map(fn (int $days) => Stat::make(
                $days === 1 ? 'فعال امروز' : 'فعال در '.AnalyticsLabels::period($days),
                $summary['active'][$days],
            )->description(self::AS_OF_NOW))->all(),
            Stat::make('مشترکین فعال', $summary['active_subscribers'])->description(self::AS_OF_NOW),
            Stat::make('مرور لایتنر', $summary['reviews'])->description($inPeriod),
        ];
    }
}
