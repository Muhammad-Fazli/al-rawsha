<?php

namespace App\Filament\Resources\Plans\Tables;

use App\Filament\Support\Format;
use Filament\Actions\EditAction;
use Filament\Tables\Columns\IconColumn;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class PlansTable
{
    public static function configure(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->label('نام')->searchable(),
                TextColumn::make('duration_days')->label('مدت')->suffix(' روز')->sortable(),
                TextColumn::make('price_toman')
                    ->label('قیمت')
                    ->formatStateUsing(fn (?int $state) => Format::toman($state))
                    ->placeholder('—')
                    ->sortable(),
                IconColumn::make('is_active')->label('فعال')->boolean(),
                TextColumn::make('subscriptions_count')->label('تعداد اشتراک‌ها')->counts('subscriptions')->sortable(),
            ])
            ->defaultSort('duration_days')
            ->recordActions([
                EditAction::make(),
            ]);
    }
}
