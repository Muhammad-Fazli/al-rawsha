<?php

namespace App\Filament\Resources\PhraseCategories\Tables;

use App\Filament\Support\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class PhraseCategoriesTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [
            TextColumn::make('title')->label('عنوان')->searchable(),
            TextColumn::make('slug')->label('نشانه')->searchable(),
        ]);
    }
}
