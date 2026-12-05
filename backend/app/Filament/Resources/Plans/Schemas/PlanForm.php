<?php

namespace App\Filament\Resources\Plans\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;

class PlanForm
{
    private const MAX_DURATION_DAYS = 3650;

    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('name')->label('نام')->required()->maxLength(100),
                TextInput::make('duration_days')
                    ->label('مدت')
                    ->required()
                    ->integer()
                    ->minValue(1)
                    ->maxValue(self::MAX_DURATION_DAYS)
                    ->suffix('روز'),
                TextInput::make('price_toman')->label('قیمت')->integer()->minValue(0)->suffix('تومان'),
                Toggle::make('is_active')->label('فعال')->default(true),
            ]);
    }
}
