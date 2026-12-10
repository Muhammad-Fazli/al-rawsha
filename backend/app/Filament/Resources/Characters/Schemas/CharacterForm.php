<?php

namespace App\Filament\Resources\Characters\Schemas;

use Filament\Forms\Components\ColorPicker;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Forms\Components\Toggle;
use Filament\Schemas\Schema;

class CharacterForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('slug')->label('نشانه')->required()->maxLength(60)->rule('alpha_dash')->unique(table: 'characters', ignoreRecord: true)->visibleOn('create'),
                TextInput::make('name')->label('نام')->required()->maxLength(100),
                Toggle::make('name_is_arabic')->label('نام عربی است'),
                TextInput::make('photo')->label('مسیر عکس')->maxLength(255),
                TextInput::make('photo_position')->label('موقعیت عکس')->maxLength(50),
                ColorPicker::make('look.bg.0')->label('پس‌زمینه ۱'),
                ColorPicker::make('look.bg.1')->label('پس‌زمینه ۲'),
                ColorPicker::make('look.skin')->label('رنگ پوست'),
                ColorPicker::make('look.hair')->label('رنگ مو'),
                ColorPicker::make('look.top')->label('رنگ لباس'),
                Select::make('look.style')->label('مدل مو')->options([
                    'short' => 'کوتاه', 'long' => 'بلند', 'bun' => 'گوجه‌ای', 'bald' => 'کچل',
                ]),
                Toggle::make('look.glasses')->label('عینک'),
                Toggle::make('look.collar')->label('یقه'),
            ])
            ->columns(1);
    }
}
