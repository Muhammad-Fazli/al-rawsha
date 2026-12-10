<?php

namespace App\Filament\Resources\GrammarCategories\Schemas;

use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class GrammarCategoryForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('number')->label('شماره')->numeric()->required()->minValue(1)->unique(table: 'grammar_categories', ignoreRecord: true)->visibleOn('create'),
                TextInput::make('title')->label('عنوان')->required()->maxLength(150),
            ])
            ->columns(1);
    }
}
