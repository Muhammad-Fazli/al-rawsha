<?php

namespace App\Filament\Resources\PhraseCategories\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class PhraseCategoryForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('slug')->label('نشانه')->required()->maxLength(100)->rule('alpha_dash')->unique(table: 'phrase_categories', ignoreRecord: true)->visibleOn('create'),
                TextInput::make('title')->label('عنوان')->required()->maxLength(100),
            ])
            ->columns(1);
    }
}
