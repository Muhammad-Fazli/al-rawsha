<?php

namespace App\Filament\Widgets\Analytics;

use App\Filament\Concerns\ReadsAnalytics;
use App\Filament\Support\AnalyticsColumns;
use App\Filament\Support\AnalyticsLabels;
use Filament\Tables\Table;
use Filament\Widgets\TableWidget;

/** The words learners struggle with in the period. */
class HardWords extends TableWidget
{
    use ReadsAnalytics;

    public function table(Table $table): Table
    {
        return $table
            ->heading('کلمه‌های سخت')
            ->description(fn () => 'در '.AnalyticsLabels::period($this->period()))
            ->records(fn () => $this->analytics()->hardWords($this->period()))
            ->paginated(false)
            ->columns([
                ...AnalyticsColumns::word(),
                AnalyticsColumns::count('hard_grades', 'سخت'),
                AnalyticsColumns::count('quiz_mistakes', 'اشتباه در آزمون'),
                AnalyticsColumns::count('struggles', 'جمع'),
            ])
            ->emptyStateHeading('در این بازه هنوز کلمه‌ی سختی ثبت نشده است.');
    }
}
