<?php

namespace App\Filament\Resources\Items\Schemas;

use App\Filament\Support\ContentLabels;
use App\Models\Lesson;
use App\Services\Content\CardImageStore;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Component;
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
                Select::make('kind')->label('نوع')->options(ContentLabels::itemKinds())->required(),
                ...self::textFields(),
                TextInput::make('verb_pattern')
                    ->label('وزن فعل')
                    ->maxLength(128)
                    ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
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
        return [
            TextInput::make('arabic')
                ->label('عربی')
                ->required()
                ->maxLength(255)
                ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
            TextInput::make('meaning')->label('معنی')->required()->maxLength(255),
            Repeater::make('examples')
                ->label('مثال‌ها')
                ->simple(
                    TextInput::make('example')
                        ->required()
                        ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
                )
                ->reorderable()
                ->addActionLabel('افزودن مثال'),
            TextInput::make('plural')
                ->label('جمع')
                ->maxLength(64)
                ->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
        ];
    }
}
