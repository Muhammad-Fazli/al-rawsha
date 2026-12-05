<?php

namespace App\Filament\Resources\InboxEntries\Schemas;

use App\Enums\InboxEntryKind;
use App\Filament\Resources\Items\Schemas\ItemForm;
use App\Filament\Resources\Lessons\Schemas\SectionForm;
use App\Filament\Support\StudyContent;
use App\Models\InboxEntry;
use Filament\Forms\Components\Select;
use Filament\Schemas\Components\Component;

/** The fields an admin may correct when approving an entry, by kind; the other forms' fields are reused. */
class InboxApprovalForm
{
    /** @return list<Component> */
    public static function fields(InboxEntry $entry): array
    {
        return match ($entry->kind) {
            InboxEntryKind::Item => [self::lesson(), ItemForm::kind(), ...ItemForm::textFields(), ItemForm::verbPattern()],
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
            default => [SectionForm::grammarCategory(), SectionForm::grammarHtml()],
        };
    }

    private static function lesson(): Select
    {
        return Select::make('lesson_id')->label('درس')->options(fn () => StudyContent::lessonOptions())->searchable()->required();
    }
}
