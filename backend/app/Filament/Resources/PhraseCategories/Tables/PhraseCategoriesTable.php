<?php

namespace App\Filament\Resources\PhraseCategories\Tables;

use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class PhraseCategoriesTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('title')->label('عنوان')->searchable(),
                TextColumn::make('slug')->label('نشانه')->searchable(),
                ContentColumns::status(),
                ContentColumns::pending(),
            ])
            ->defaultSort('position')
            ->recordActions([
                ViewAction::make(),
                EditAction::make(),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
