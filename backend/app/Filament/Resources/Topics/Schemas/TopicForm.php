<?php

namespace App\Filament\Resources\Topics\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class TopicForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('title')->label('عنوان')->required()->maxLength(100),
                TextInput::make('icon')->label('آیکون')->required()->maxLength(50),
            ])
            ->columns(1);
    }
}
