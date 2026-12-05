<?php

namespace App\Filament\Widgets\Analytics;

use App\Filament\Concerns\ReadsAnalytics;
use App\Filament\Support\AnalyticsColumns;
use Filament\Tables\Table;
use Filament\Widgets\TableWidget;

/** The words saved by the most learners, since the start. */
class SavedWords extends TableWidget
{
    use ReadsAnalytics;

    public function table(Table $table): Table
    {
        return $table
            ->heading('پرذخیره‌ترین کلمه‌ها (از ابتدا)')
            ->records(fn () => $this->analytics()->mostSavedWords())
            ->paginated(false)
            ->columns([
                ...AnalyticsColumns::word(),
                AnalyticsColumns::count('saved_by', 'ذخیره‌شده توسط'),
            ])
            ->emptyStateHeading('هنوز کلمه‌ای ذخیره نشده است.');
    }
}
