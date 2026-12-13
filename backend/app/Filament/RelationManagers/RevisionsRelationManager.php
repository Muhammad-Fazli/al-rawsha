<?php

namespace App\Filament\RelationManagers;

use App\Models\ContentRevision;
use Filament\Resources\RelationManagers\RelationManager;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

/** Read-only change history of a content row (D-43). Attach to any resource of a Publishable model. */
class RevisionsRelationManager extends RelationManager
{
    protected static string $relationship = 'revisions';

    protected static ?string $title = 'تاریخچه‌ی تغییرات';

    public function isReadOnly(): bool
    {
        return true;
    }

    public function table(Table $table): Table
    {
        return $table
            ->modifyQueryUsing(fn (Builder $query) => $query->with('user'))
            ->columns([
                TextColumn::make('created_at')->label('زمان')->dateTime('Y-m-d H:i'),
                TextColumn::make('user.name')->label('توسط')->placeholder('سیستم'),
                TextColumn::make('action')->label('کار')->badge(),
                TextColumn::make('changes')
                    ->label('فیلدها')
                    ->state(fn (ContentRevision $record) => implode('، ', array_keys($record->changes ?? [])))
                    ->placeholder('—')
                    ->wrap(),
            ])
            ->defaultSort('id', 'desc')
            ->paginated([10, 25, 50]);
    }
}
