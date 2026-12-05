<?php

namespace App\Filament\Resources\Lessons\Schemas;

use App\Filament\Support\ContentLabels;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;

/** Form of a lesson section: the `body` fields depend on the section type. */
class SectionForm
{
    public static function configure(Schema $schema): Schema
    {
        $isType = fn (string $type) => fn (Get $get) => $get('type') === $type;

        return $schema
            ->components([
                Select::make('type')
                    ->label('نوع')
                    ->options(ContentLabels::sectionTypes())
                    ->required()
                    ->live(),
                TextInput::make('title')->label('عنوان')->required()->maxLength(150),
                TextInput::make('grammar_cat')
                    ->label('دسته‌ی گرامر')
                    ->integer()
                    ->minValue(0)
                    ->visible($isType('grammar')),

                Repeater::make('body.lines')
                    ->label('خط‌های گفتگو')
                    ->schema([
                        Textarea::make('ar')
                            ->label('عربی')
                            ->required()
                            ->rows(2)
                            ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
                        Textarea::make('fa')->label('فارسی')->required()->rows(2),
                    ])
                    ->columns(2)
                    ->reorderable()
                    ->visible($isType('dialogue')),

                // Raw HTML with its classes is kept as written, so this is a plain textarea, not a rich editor.
                Textarea::make('body.html')
                    ->label('محتوای HTML')
                    ->required()
                    ->rows(14)
                    ->extraInputAttributes(['dir' => 'ltr', 'spellcheck' => 'false', 'class' => 'font-mono'])
                    ->visible($isType('grammar')),

                Textarea::make('body.ar')
                    ->label('عربی')
                    ->required()
                    ->rows(6)
                    ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES)
                    ->visible($isType('passage')),
                Textarea::make('body.fa')
                    ->label('فارسی')
                    ->required()
                    ->rows(6)
                    ->visible($isType('passage')),
            ])
            ->columns(1);
    }
}
