<?php

namespace App\Filament\Resources\GrammarCategories\Tables;

use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class GrammarCategoriesTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('number')->label('شماره')->sortable(),
                TextColumn::make('title')->label('عنوان')->searchable(),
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
