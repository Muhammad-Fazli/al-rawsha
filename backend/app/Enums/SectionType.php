<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/** The kinds of lesson section (stored in `lesson_sections.type`). */
enum SectionType: string implements HasLabel
{
    case Dialogue = 'dialogue';
    case Grammar = 'grammar';
    case Passage = 'passage';

    public function getLabel(): string
    {
        return match ($this) {
            self::Dialogue => 'گفتگو',
            self::Grammar => 'نکته‌ی گرامری',
            self::Passage => 'متن',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
