<?php

namespace App\Filament\Resources\Items\Schemas;

use App\Enums\WordRole;
use App\Filament\Support\ContentLabels;
use App\Models\Lesson;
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
                    ->required(),
                self::kind()->live(),
                Select::make('phrase_category_id')->label('گروه عبارت')->relationship('phraseCategory', 'title')->preload()->visible(fn (Get $get) => in_array($get('kind'), ['idiom', 'sentence'], true)),
                Select::make('role')->label('نقش دستوری')->options(WordRole::class)->visible(fn (Get $get) => $get('kind') === 'word'),
                ...self::textFields(),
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
