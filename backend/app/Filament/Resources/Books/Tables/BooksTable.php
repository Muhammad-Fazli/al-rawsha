<?php

namespace App\Filament\Resources\Books\Tables;

use App\Filament\Actions\ContentActions;
use App\Filament\Support\ContentColumns;
use Filament\Actions\ActionGroup;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class BooksTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('shelf'))
            ->columns([
                TextColumn::make('title')->label('عنوان')->searchable(),
                TextColumn::make('title_fa')->label('عنوان فارسی')->searchable(),
                TextColumn::make('shelf.title')->label('قفسه'),
                TextColumn::make('chapters_count')->label('فصل‌ها')->counts('chapters'),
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
