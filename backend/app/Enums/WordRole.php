<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/** Grammatical tag shown on a lesson word's card (D-50). Verbs and phrases get theirs from the item kind. */
enum WordRole: string implements HasLabel
{
    case Noun = 'noun';
    case Particle = 'particle';
    case Verb = 'verb';

    public function getLabel(): string
    {
        return match ($this) {
            self::Noun => 'اسم',
            self::Particle => 'حرف',
            self::Verb => 'فعل',
        };
    }

    /** The role from the label the app's files use («اسم», «حرف», «فعل»). */
    public static function fromLabel(string $label): ?self
    {
        foreach (self::cases() as $role) {
            if ($role->getLabel() === $label) {
                return $role;
            }
        }

        return null;
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
