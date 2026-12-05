<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/** What a native proposes (D-45): new values for a word or a section, or a new word order for a lesson. */
enum ProposalKind: string implements HasLabel
{
    case Edit = 'edit';
    case Reorder = 'reorder';

    public function getLabel(): string
    {
        return match ($this) {
            self::Edit => 'اصلاح متن',
            self::Reorder => 'ترتیب کلمات',
        };
    }
}
