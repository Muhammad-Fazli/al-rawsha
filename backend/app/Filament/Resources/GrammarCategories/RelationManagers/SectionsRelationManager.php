<?php

namespace App\Filament\Resources\GrammarCategories\RelationManagers;

use App\Filament\Resources\Lessons\LessonResource;
use App\Filament\Support\ContentColumns;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** What this group holds (D-50): a row opens that record's own page, where it is edited and published. */
class SectionsRelationManager extends RelationManager
{
    protected static string $relationship = 'sections';

    protected static ?string $title = 'نکته‌های گرامر';

    public function isReadOnly(): bool
    {
        return true;
    }

    public function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('lesson'))
            ->columns([
                TextColumn::make('title')->label('عنوان')->searchable(),
                TextColumn::make('lesson.title')->label('درس'),
                ContentColumns::status(),
            ])
            ->recordUrl(fn (Model $record) => LessonResource::getUrl('view', ['record' => $record->lesson_id]));
    }
}
