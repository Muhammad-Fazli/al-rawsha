<?php

namespace App\Filament\Resources\InboxEntries\Schemas;

use App\Enums\InboxEntryKind;
use App\Filament\Resources\Items\Schemas\ItemForm;
use App\Filament\Resources\Lessons\Schemas\SectionForm;
use App\Filament\Support\StudyContent;
use App\Models\GrammarCategory;
use App\Models\InboxEntry;
use App\Models\PhraseCategory;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Schemas\Components\Component;
use Filament\Schemas\Components\Utilities\Get;

/** The fields an admin may correct when approving an entry, by kind; the other forms' fields are reused. */
class InboxApprovalForm
{
    /** @return list<Component> */
    public static function fields(InboxEntry $entry): array
    {
        return match ($entry->kind) {
            InboxEntryKind::Item => [self::lesson(), ItemForm::kind(), self::phraseCategory(), ...ItemForm::textFields(), ItemForm::verbPattern()],
            InboxEntryKind::Chapter => [
                TextInput::make('title')->label('عنوان')->required()->maxLength(150)->extraInputAttributes(['dir' => 'rtl']),
                TextInput::make('title_fa')->label('عنوان فارسی')->maxLength(150),
                Repeater::make('paragraphs')->label('متن (بندها)')->columns(2)->required()->schema([
                    Textarea::make('ar')->label('عربی')->required()->rows(3)->extraInputAttributes(['dir' => 'rtl']),
                    Textarea::make('fa')->label('فارسی')->required()->rows(3),
                ])->addActionLabel('افزودن بند'),
            ],
            InboxEntryKind::Section => [self::lesson(), SectionForm::title(), ...self::bodyFields($entry->payload['type'])],
            InboxEntryKind::Merge => [
                ItemForm::meaning()->helperText(isset($entry->payload['meaning_alternative']) ? 'معنی پیشنهادی ربات: '.$entry->payload['meaning_alternative'] : null),
                ItemForm::examples(),
                ItemForm::plural(),
                ItemForm::verbPattern(),
            ],
        };
    }

    /** @return list<Component> */
    private static function bodyFields(string $type): array
    {
        return match ($type) {
            'dialogue' => [SectionForm::dialogueLines()],
            'passage' => SectionForm::passageFields(),
            default => [
                Select::make('grammar_cat')->label('دسته‌ی گرامر')->options(fn () => GrammarCategory::orderBy('position')->pluck('title', 'number')->all()),
                SectionForm::grammarHtml(),
            ],
        };
    }

    private static function phraseCategory(): Select
    {
        return Select::make('phrase_category_id')->label('گروه عبارت')
            ->options(fn () => PhraseCategory::orderBy('position')->pluck('title', 'id')->all())
            ->visible(fn (Get $get) => in_array($get('kind'), ['idiom', 'sentence'], true));
    }

    private static function lesson(): Select
    {
        return Select::make('lesson_id')->label('درس')->options(fn () => StudyContent::lessonOptions())->searchable()->required();
    }
}
