<?php

namespace App\Filament\Widgets\Analytics;

use App\Filament\Concerns\ReadsAnalytics;
use App\Filament\Support\AnalyticsLabels;
use Filament\Widgets\ChartWidget;

/** New and active learners per day of the period. */
class ActivityChart extends ChartWidget
{
    use ReadsAnalytics;

    protected int|string|array $columnSpan = 'full';

    protected ?string $maxHeight = '20rem';

    public function getHeading(): string
    {
        return 'کاربران روزانه، '.AnalyticsLabels::period($this->period());
    }

    protected function getType(): string
    {
        return 'line';
    }

    protected function getData(): array
    {
        $daily = collect($this->analytics()->daily($this->period()));

        return [
            'labels' => $daily->keys()->map(AnalyticsLabels::day(...))->all(),
            'datasets' => [
                ['label' => 'کاربران جدید', 'data' => $daily->pluck('new_learners')->all(), 'borderColor' => '#2563eb', 'backgroundColor' => '#2563eb'],
                ['label' => 'کاربران فعال', 'data' => $daily->pluck('active')->all(), 'borderColor' => '#f59e0b', 'backgroundColor' => '#f59e0b'],
            ],
        ];
    }

    protected function getOptions(): array
    {
        return ['scales' => ['y' => ['beginAtZero' => true, 'ticks' => ['precision' => 0]]]];
    }
}
