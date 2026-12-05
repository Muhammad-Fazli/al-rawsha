<?php

namespace App\Filament\Pages;

use App\Filament\Support\AnalyticsLabels;
use App\Filament\Widgets\Analytics\ActivityChart;
use App\Filament\Widgets\Analytics\HardWords;
use App\Filament\Widgets\Analytics\LearnerStats;
use App\Filament\Widgets\Analytics\LessonReport;
use App\Filament\Widgets\Analytics\SavedWords;
use App\Models\User;
use App\Services\Analytics\AnalyticsPeriod;
use BackedEnum;
use Filament\Forms\Components\Select;
use Filament\Pages\Dashboard;
use Filament\Pages\Dashboard\Concerns\HasFiltersForm;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;

/**
 * Learner analytics for admins (D-47). A dashboard page whose period filter reaches every widget
 * as `pageFilters`; widgets fall back to the default period for a missing or unknown value.
 */
class Analytics extends Dashboard
{
    use HasFiltersForm;

    protected static string $routePath = 'analytics';

    protected static string|BackedEnum|null $navigationIcon = Heroicon::OutlinedChartBar;

    protected static ?string $navigationLabel = 'آمار';

    protected static ?string $title = 'آمار';

    protected static ?int $navigationSort = -1;

    public static function canAccess(): bool
    {
        return (bool) auth()->user()?->can('viewAnalytics', User::class);
    }

    public function filtersForm(Schema $schema): Schema
    {
        return $schema->components([
            Select::make('period')
                ->label('بازه‌ی زمانی')
                ->options(AnalyticsLabels::periodOptions())
                ->default(AnalyticsPeriod::default()->length)
                ->selectablePlaceholder(false),
        ]);
    }

    public function getWidgets(): array
    {
        return [LearnerStats::class, ActivityChart::class, LessonReport::class, HardWords::class, SavedWords::class];
    }
}
