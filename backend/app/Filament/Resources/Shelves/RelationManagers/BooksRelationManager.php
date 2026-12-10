<?php

namespace App\Filament\Resources\Shelves\RelationManagers;

use App\Filament\Resources\Books\BookResource;
use App\Filament\Support\ContentColumns;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** What this group holds (D-50): a row opens that record's own page, where it is edited and published. */
class BooksRelationManager extends RelationManager
{
    protected static string $relationship = 'books';

    protected static ?string $title = 'کتاب‌ها';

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
                TextColumn::make('title_fa')->label('عنوان فارسی'),
                ContentColumns::status(),
            ])
            ->recordUrl(fn (Model $record) => BookResource::getUrl('edit', ['record' => $record]));
    }
}
