<?php

namespace App\Filament\Resources\Items\Tables;

use App\Enums\ContentStatus;
use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use App\Filament\Support\ContentLabels;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\Level;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\ImageColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Filters\SelectFilter;
use Filament\Tables\Filters\TernaryFilter;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class ItemsTable
{
    /** The global list of words. */
    public static function configure(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('lesson.level', 'level', 'topic', 'phraseCategory'))
            ->columns([
                TextColumn::make('public_id')->label('شناسه')->searchable()->toggleable(isToggledHiddenByDefault: true),
                ...self::columns(),
                TextColumn::make('phraseCategory.title')->label('گروه عبارت')->toggleable(),
                TextColumn::make('topic.title')->label('موضوع')->toggleable(),
                TextColumn::make('lesson.title')
                    ->label('درس')
                    ->state(fn (Item $record) => ContentLabels::itemPlace($record)),
            ])
            ->filters([
                SelectFilter::make('phrase_category_id')->label('گروه عبارت')->relationship('phraseCategory', 'title')->preload(),
                SelectFilter::make('topic_id')->label('موضوع')->relationship('topic', 'title')->preload(),
                SelectFilter::make('kind')->label('نوع')->options(ContentLabels::itemKinds()),
                SelectFilter::make('level')
                    ->label('سطح')
                    ->options(fn () => Level::orderBy('number')->get()->mapWithKeys(fn (Level $level) => [$level->id => "{$level->number} — {$level->title}"]))
                    ->query(fn (Builder $query, array $data) => $query->when(
                        $data['value'],
                        fn (Builder $query, $levelId) => $query->where(fn (Builder $query) => $query
                            ->where('level_id', $levelId)
                            ->orWhereHas('lesson', fn (Builder $lessons) => $lessons->where('level_id', $levelId))),
                    )),
                SelectFilter::make('lesson_id')
                    ->label('درس')
                    ->relationship('lesson', 'title', fn (Builder $query) => $query->with('level'))
                    ->getOptionLabelFromRecordUsing(fn (Lesson $lesson) => ContentLabels::lesson($lesson))
                    ->searchable()
                    ->preload(),
                SelectFilter::make('status')->label('وضعیت')->options(ContentStatus::class),
                TernaryFilter::make('has_picture')
                    ->label('تصویر')
                    ->placeholder('همه')
                    ->trueLabel('دارای تصویر')
                    ->falseLabel('بدون تصویر')
                    ->queries(
                        true: fn (Builder $query) => $query->whereNotNull('image_path'),
                        false: fn (Builder $query) => $query->whereNull('image_path'),
                        blank: fn (Builder $query) => $query,
                    ),
            ])
            ->defaultSort('rank')
            ->recordActions([
                ViewAction::make(),
                EditAction::make(),
                ActionGroup::make(ContentActions::all()),
            ]);
    }

    /** Columns both the global list and a lesson's words tab show. */
    public static function columns(): array
    {
        return [
            ImageColumn::make('image_path')->label('تصویر')->disk(config('content.images.disk'))->square(),
            TextColumn::make('arabic')
                ->label('عربی')
                ->searchable()
                ->extraAttributes(ContentLabels::ARABIC_ATTRIBUTES),
            TextColumn::make('meaning')->label('معنی')->searchable(),
            TextColumn::make('kind')
                ->label('نوع')
                ->badge()
                ->formatStateUsing(fn (string $state) => ContentLabels::itemKinds()[$state] ?? $state),
            ContentColumns::status(),
            ContentColumns::pending(),
        ];
    }
}
