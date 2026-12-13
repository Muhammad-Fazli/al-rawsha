<?php

namespace App\Filament\Resources\GrammarCategories\Tables;

use App\Filament\Support\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class GrammarCategoriesTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [
            TextColumn::make('number')->label('شماره')->sortable(),
            TextColumn::make('title')->label('عنوان')->searchable(),
        ]);
    }
}
