<?php

namespace App\Filament\Resources\Topics\RelationManagers;

use App\Filament\Resources\Lessons\LessonResource;
use App\Filament\Support\ContentColumns;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** What this group holds (D-50): a row opens that record's own page, where it is edited and published. */
class LessonsRelationManager extends RelationManager
{
    protected static string $relationship = 'lessons';

    protected static ?string $title = 'درس‌ها';

    public function isReadOnly(): bool
    {
        return true;
    }

    public function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query)
            ->columns([
                TextColumn::make('title')->label('عنوان'),
                TextColumn::make('items_count')->label('کلمه‌ها')->counts('items'),
                ContentColumns::status(),
            ])
            ->recordUrl(fn (Model $record) => LessonResource::getUrl('view', ['record' => $record]));
    }
}
