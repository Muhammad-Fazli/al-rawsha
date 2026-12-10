<?php

namespace App\Filament\Resources\Characters\Tables;

use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class CharactersTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->label('نام')->searchable(),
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
