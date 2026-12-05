<?php

namespace App\Filament\Resources\Levels\Schemas;

use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class LevelForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('title')->label('عنوان')->required()->maxLength(100),
                Textarea::make('intro')->label('مقدمه')->rows(4),
            ])
            ->columns(1);
    }
}
