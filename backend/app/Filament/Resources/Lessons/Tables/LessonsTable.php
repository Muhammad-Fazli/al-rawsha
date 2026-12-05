<?php

namespace App\Filament\Resources\Lessons\Tables;

use App\Enums\ContentStatus;
use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use App\Models\Lesson;
use App\Models\Level;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class LessonsTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('level')->withCount('items'))
            ->columns([
                self::keyColumn(),
                TextColumn::make('level.title')->label('سطح'),
                TextColumn::make('title')->label('عنوان')->searchable(),
                ContentColumns::status(),
                ContentColumns::pending(),
                TextColumn::make('items_count')->label('کلمه‌ها')->sortable(),
            ])
            ->filters([
                SelectFilter::make('level_id')
                    ->label('سطح')
                    ->relationship('level', 'title', fn (Builder $query) => $query->orderBy('number'))
                    ->getOptionLabelFromRecordUsing(fn (Level $level) => "{$level->number} — {$level->title}"),
                SelectFilter::make('status')->label('وضعیت')->options(ContentStatus::class),
            ])
            ->defaultSort(fn (Builder $query) => $query
                ->orderBy(Level::query()->select('number')->whereColumn('levels.id', 'lessons.level_id'))
                ->orderBy('position'))
            ->recordActions([
                ViewAction::make(),
                EditAction::make(),
                ActionGroup::make(ContentActions::all()),
            ]);
    }

    /** "{level}-{number}", the key shown to humans; the lesson's level must be loaded. */
    public static function keyColumn(): TextColumn
    {
        return TextColumn::make('key')->label('کلید')->state(fn (Lesson $record) => $record->key());
    }
}
