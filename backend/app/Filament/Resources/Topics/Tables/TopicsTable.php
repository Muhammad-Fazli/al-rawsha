<?php

namespace App\Filament\Resources\Topics\Tables;

use App\Filament\Support\ContentTable;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class TopicsTable
{
    public static function configure(Table $table): Table
    {
        return ContentTable::configure($table, [
            TextColumn::make('title')->label('عنوان')->searchable(),
            TextColumn::make('slug')->label('نشانه')->searchable(),
        ]);
    }
}
