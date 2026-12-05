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
                self::title(),
                self::grammarCategory()->visible($isType('grammar')),

                self::dialogueLines()->visible($isType('dialogue')),

                self::grammarHtml()->visible($isType('grammar')),

                ...array_map(fn (Textarea $field) => $field->visible($isType('passage')), self::passageFields()),
            ])
            ->columns(1);
    }

    public static function title(): TextInput
    {
        return TextInput::make('title')->label('عنوان')->required()->maxLength(150);
    }

    public static function grammarCategory(): TextInput
    {
        return TextInput::make('grammar_cat')->label('دسته‌ی گرامر')->integer()->minValue(0);
    }

    /** Raw HTML with its classes is kept as written, so this is a plain textarea, not a rich editor. */
    public static function grammarHtml(): Textarea
    {
        return Textarea::make('body.html')
            ->label('محتوای HTML')
            ->required()
            ->rows(14)
            ->extraInputAttributes(['dir' => 'ltr', 'spellcheck' => 'false', 'class' => 'font-mono']);
    }

    /** The lines of a dialogue; also used by the correction proposal form. */
    public static function dialogueLines(): Repeater
    {
        return Repeater::make('body.lines')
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
            ->reorderable();
    }

    /**
     * The Arabic text and its Persian translation of a passage; also used by the correction proposal form.
     *
     * @return list<Textarea>
     */
    public static function passageFields(): array
    {
        return [
            Textarea::make('body.ar')
                ->label('عربی')
                ->required()
                ->rows(6)
                ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
            Textarea::make('body.fa')
                ->label('فارسی')
                ->required()
                ->rows(6),
        ];
    }
}
