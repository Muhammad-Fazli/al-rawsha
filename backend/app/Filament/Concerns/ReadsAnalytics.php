<?php

namespace App\Filament\Concerns;

use App\Models\User;
use App\Services\Analytics\AnalyticsPeriod;
use App\Services\Analytics\LearnerAnalytics;
use Filament\Widgets\Concerns\InteractsWithPageFilters;

/**
 * For the widgets of the Analytics page: admins only, listed on that page alone (not on the
 * dashboard), reading the page's period filter. An unknown period falls back to the default.
 */
trait ReadsAnalytics
{
    use InteractsWithPageFilters;

    public static function isDiscovered(): bool
    {
        return false;
    }

    public static function canView(): bool
    {
        return (bool) auth()->user()?->can('viewAnalytics', User::class);
    }

    protected function period(): AnalyticsPeriod
    {
        $length = (int) ($this->pageFilters['period'] ?? 0);

        return in_array($length, AnalyticsPeriod::lengths(), true)
            ? AnalyticsPeriod::lastDays($length)
            : AnalyticsPeriod::default();
    }

    protected function analytics(): LearnerAnalytics
    {
        return app(LearnerAnalytics::class);
    }
}
