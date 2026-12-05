<?php

namespace App\Filament\Widgets\Analytics;

use App\Filament\Concerns\ReadsAnalytics;
use App\Filament\Support\ContentLabels;
use App\Models\Lesson;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Filament\Widgets\TableWidget;
use Illuminate\Support\Collection;

/** Per lesson: how many learners opened and completed it and how the quizzes went, since the start. */
class LessonReport extends TableWidget
{
    use ReadsAnalytics;

    protected int|string|array $columnSpan = 'full';

    public function table(Table $table): Table
    {
        return $table
            ->heading('گزارش درس‌ها (از ابتدا)')
            ->description('این آمار از ابتدا شمرده می‌شود و به بازه‌ی زمانی بستگی ندارد.')
            ->records(fn (?string $sortColumn, ?string $sortDirection) => $this->lessons($sortColumn, $sortDirection))
            ->paginated(false)
            ->columns([
                TextColumn::make('level')->label('سطح')->state(fn (Lesson $record) => $record->level->number),
                TextColumn::make('lesson')->label('درس')->state(fn (Lesson $record) => ContentLabels::lesson($record)),
                TextColumn::make('opened')->label('بازشده')->numeric()->sortable(),
                TextColumn::make('completed')->label('کامل‌شده')->numeric()->sortable(),
                TextColumn::make('completion_rate')
                    ->label('درصد تکمیل')
                    ->state(fn (Lesson $record) => self::completionRate($record))
                    ->suffix('%')
                    ->placeholder('—')
                    ->sortable(),
                TextColumn::make('quizzes')->label('آزمون‌ها')->numeric()->sortable(),
                TextColumn::make('quiz_average')
                    ->label('میانگین نمره‌ی آزمون')
                    ->placeholder('—')
                    ->sortable(),
            ]);
    }

    /** @return Collection<int, Lesson> in course order, or by the sorted column */
    private function lessons(?string $sortColumn, ?string $sortDirection): Collection
    {
        $lessons = $this->analytics()->lessons();
        $descending = $sortDirection === 'desc';

        return match ($sortColumn) {
            'completion_rate' => $lessons->sortBy(self::completionRate(...), descending: $descending)->values(),
            'opened', 'completed', 'quizzes', 'quiz_average' => $lessons->sortBy($sortColumn, descending: $descending)->values(),
            default => $lessons,
        };
    }

    /** Percent of the learners who opened the lesson that completed it; null when nobody opened it. */
    private static function completionRate(Lesson $lesson): ?int
    {
        return $lesson->opened ? (int) round($lesson->completed / $lesson->opened * 100) : null;
    }
}
