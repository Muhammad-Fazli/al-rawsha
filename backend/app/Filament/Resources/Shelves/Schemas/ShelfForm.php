<?php

namespace App\Filament\Resources\Shelves\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class ShelfForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('slug')->label('نشانه')->required()->maxLength(100)->rule('alpha_dash')->unique(table: 'shelves', ignoreRecord: true)->visibleOn('create'),
                TextInput::make('title')->label('عنوان')->required()->maxLength(100),
                TextInput::make('subtitle')->label('زیرعنوان')->maxLength(255),
            ])
            ->columns(1);
    }
}
