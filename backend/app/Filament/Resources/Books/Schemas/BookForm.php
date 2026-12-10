<?php

namespace App\Filament\Resources\Books\Schemas;

use App\Models\Character;
use Filament\Forms\Components\ColorPicker;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Schema;

class BookForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                TextInput::make('slug')->label('نشانه')->required()->maxLength(100)->rule('alpha_dash')->unique(table: 'books', ignoreRecord: true)->visibleOn('create'),
                Select::make('shelf_id')->label('قفسه')->relationship('shelf', 'title')->required()->preload(),
                TextInput::make('title')->label('عنوان')->required()->maxLength(150),
                TextInput::make('title_fa')->label('عنوان فارسی')->maxLength(150),
                Textarea::make('blurb')->label('معرفی')->rows(3),
                ColorPicker::make('cover.0')->label('رنگ جلد ۱'),
                ColorPicker::make('cover.1')->label('رنگ جلد ۲'),
                Select::make('people')->label('شخصیت‌ها')->multiple()->options(fn () => Character::orderBy('position')->pluck('name', 'slug')->all()),
            ])
            ->columns(1);
    }
}
