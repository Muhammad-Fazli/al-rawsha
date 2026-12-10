<?php

namespace App\Filament\Resources\InboxEntries\Tables;

use App\Enums\InboxEntryKind;
use App\Enums\ReviewStatus;
use App\Filament\Resources\InboxEntries\Actions\InboxActions;
use App\Filament\Support\ContentLabels;
use App\Filament\Support\Format;
use App\Filament\Support\InboxPresenter;
use App\Models\InboxEntry;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\Filter;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class InboxEntriesTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with(InboxPresenter::eagerLoad()))
            ->columns([
                TextColumn::make('kind')->label('نوع')->badge(),
                TextColumn::make('title')
                    ->label('عربی / عنوان')
                    ->state(fn (InboxEntry $record) => InboxPresenter::title($record))
                    ->extraAttributes(fn (InboxEntry $record) => InboxPresenter::titleIsArabic($record) ? ContentLabels::ARABIC_ATTRIBUTES : []),
                TextColumn::make('summary')
                    ->label('معنی')
                    ->state(fn (InboxEntry $record) => InboxPresenter::summary($record))
                    ->placeholder('—'),
                TextColumn::make('lesson')
                    ->label('درس')
                    ->state(fn (InboxEntry $record) => InboxPresenter::lesson($record))
                    ->badge(fn (InboxEntry $record) => InboxPresenter::needsLesson($record))
                    ->color(fn (InboxEntry $record) => InboxPresenter::needsLesson($record) ? 'warning' : null),
                TextColumn::make('item.arabic')
                    ->label('کلمه‌ی مشابه / هدف')
                    ->placeholder('—')
                    ->extraAttributes(ContentLabels::ARABIC_ATTRIBUTES),
                TextColumn::make('status')->label('وضعیت')->badge(),
                TextColumn::make('batch.file_name')->label('فایل'),
                TextColumn::make('batch.created_at')
                    ->label('تاریخ بارگذاری')
                    ->formatStateUsing(fn ($state) => Format::moment($state)),
                TextColumn::make('reviewer.name')
                    ->label('بررسی‌کننده')
                    ->state(fn (InboxEntry $record) => $record->reviewer?->getFilamentName())
                    ->placeholder('—'),
            ])
            ->filters([
                SelectFilter::make('status')->label('وضعیت')->options(ReviewStatus::class)->default(ReviewStatus::Pending->value),
                SelectFilter::make('kind')->label('نوع')->options(InboxEntryKind::class),
                SelectFilter::make('batch_id')->label('فایل')->relationship('batch', 'file_name'),
                Filter::make('no_lesson')
                    ->label(InboxPresenter::NO_LESSON)
                    ->toggle()
                    ->query(fn (Builder $query) => $query->whereNull('lesson_id')->whereNotIn('kind', [InboxEntryKind::Merge->value, InboxEntryKind::Chapter->value])),
            ])
            ->defaultSort('id')
            ->recordActions([ViewAction::make(), InboxActions::approve(), InboxActions::reject()]);
    }
}
