<?php

namespace App\Filament\Resources\Items\Schemas;

use App\Enums\WordRole;
use App\Filament\Support\ContentLabels;
use App\Models\Lesson;
use App\Models\Level;
use App\Services\Content\CardImageStore;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Component;
use Filament\Schemas\Components\Utilities\Get;
use Filament\Schemas\Schema;
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;

/** Form of a word, shared by the words list and a lesson's words tab. */
class ItemForm
{
    public static function configure(Schema $schema): Schema
    {
        return $schema
            ->components([
                Select::make('lesson_id')
                    ->label('درس')
                    ->relationship('lesson', 'title', fn ($query) => $query->with('level'))
                    ->getOptionLabelFromRecordUsing(fn (Lesson $lesson) => ContentLabels::lesson($lesson))
                    ->searchable()
                    ->preload()
                    ->live()
                    ->helperText('بدون درس، کلمه فقط به یک سطح تعلق دارد.')
                    ->required(fn (Get $get) => blank($get('level_id'))),
                Select::make('level_id')
                    ->label('سطح')
                    ->relationship('level', 'title')
                    ->getOptionLabelFromRecordUsing(fn (Level $level) => "{$level->number} — {$level->title}")
                    ->preload()
                    ->live()
                    ->visible(fn (Get $get) => blank($get('lesson_id')))
                    ->required(fn (Get $get) => blank($get('lesson_id'))),
                Select::make('topic_id')->label('موضوع')->relationship('topic', 'title')->preload()->visible(fn (Get $get) => in_array($get('kind'), ['word', 'verb'], true)),
                self::kind()->live(),
                Select::make('phrase_category_id')->label('گروه عبارت')->relationship('phraseCategory', 'title')->preload()->visible(fn (Get $get) => in_array($get('kind'), ['idiom', 'sentence'], true)),
                Select::make('role')->label('نقش دستوری')->options(WordRole::class)->visible(fn (Get $get) => $get('kind') === 'word'),
                ...self::textFields(),
                self::exampleTranslations(),
                self::verbPattern(),
                FileUpload::make('image_path')
                    ->label('تصویر')
                    ->image()
                    ->imageEditor()
                    ->disk(config('content.images.disk'))
                    ->maxSize(config('content.images.max_upload_kb'))
                    ->saveUploadedFileUsing(fn (TemporaryUploadedFile $file) => app(CardImageStore::class)->store($file))
                    // The publisher deletes files: a draft must not remove the live picture.
                    ->deleteUploadedFileUsing(fn () => null),
            ])
            ->columns(1);
    }

    /**
     * The text a native may correct: Arabic, meaning, examples, plural. Shared with the correction proposal form.
     *
     * @return list<Component>
     */
    public static function textFields(): array
    {
        return [self::arabic(), self::meaning(), self::examples(), self::plural()];
    }

    public static function kind(): Select
    {
        return Select::make('kind')->label('نوع')->options(ContentLabels::itemKinds())->required();
    }

    public static function arabic(): TextInput
    {
        return TextInput::make('arabic')
            ->label('عربی')
            ->required()
            ->maxLength(255)
            ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES);
    }

    public static function meaning(): TextInput
    {
        return TextInput::make('meaning')->label('معنی')->required()->maxLength(255);
    }

    public static function examples(): Repeater
    {
        return Repeater::make('examples')
            ->label('مثال‌ها')
            ->simple(
                TextInput::make('example')
                    ->required()
                    ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
            )
            ->reorderable()
            ->addActionLabel('افزودن مثال');
    }

    /** Persian translations, in the order of the examples above. */
    public static function exampleTranslations(): Repeater
    {
        return Repeater::make('example_translations')
            ->label('ترجمه‌ی مثال‌ها')
            ->simple(TextInput::make('translation')->required())
            ->reorderable()
            ->addActionLabel('افزودن ترجمه')
            ->helperText('به ترتیب مثال‌ها؛ می‌تواند کوتاه‌تر باشد.');
    }

    public static function plural(): TextInput
    {
        return TextInput::make('plural')
            ->label('جمع')
            ->maxLength(64)
            ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES);
    }

    public static function verbPattern(): TextInput
    {
        return TextInput::make('verb_pattern')
            ->label('وزن فعل')
            ->maxLength(128)
            ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES);
    }
}
