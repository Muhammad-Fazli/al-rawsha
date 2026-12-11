<?php

namespace App\Filament\Resources\Topics\RelationManagers;

use App\Filament\Resources\Items\ItemResource;
use App\Filament\Support\ContentColumns;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** What this topic holds (D-52): a row opens that word's own page, where it is edited and published. */
class ItemsRelationManager extends RelationManager
{
    protected static string $relationship = 'items';

    protected static ?string $title = 'کلمه‌ها';

    public function isReadOnly(): bool
    {
        return true;
    }

    public function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->orderBy('rank'))
            ->columns([
                TextColumn::make('arabic')->label('عربی')->searchable(),
                TextColumn::make('meaning')->label('معنی')->searchable()->limit(60),
                TextColumn::make('kind')->label('نوع'),
                ContentColumns::status(),
            ])
            ->recordUrl(fn (Model $record) => ItemResource::getUrl('edit', ['record' => $record]));
    }
}
