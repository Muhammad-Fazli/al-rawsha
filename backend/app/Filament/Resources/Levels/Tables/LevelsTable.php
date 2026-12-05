<?php

namespace App\Filament\Resources\Levels\Tables;

use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class LevelsTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn ($query) => $query->withCount('lessons'))
            ->columns([
                TextColumn::make('number')->label('شماره')->sortable(),
                TextColumn::make('title')->label('عنوان')->searchable(),
                ContentColumns::status(),
                TextColumn::make('lessons_count')->label('درس‌ها')->sortable(),
                ContentColumns::pending(),
            ])
            ->defaultSort('number')
            ->recordActions([
                ViewAction::make(),
                EditAction::make(),
                ActionGroup::make(ContentActions::all()),
            ]);
    }
}
