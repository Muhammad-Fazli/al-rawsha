<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/**
 * What an inbox entry would change on approval (D-48): add a new word to a lesson, add a new
 * section to a lesson, or add details (examples, plural, pattern) to a word the site already has.
 */
enum InboxEntryKind: string implements HasLabel
{
    case Item = 'item';
    case Section = 'section';
    case Merge = 'merge';
    case Chapter = 'chapter';

    public function getLabel(): string
    {
        return match ($this) {
            self::Item => 'کلمه‌ی جدید',
            self::Section => 'بخش جدید درس',
            self::Merge => 'تکمیل کلمه‌ی موجود',
            self::Chapter => 'فصل / داستان',
        };
    }
}
