<?php

namespace App\Enums;

/** Which set of cards a study round draws from. Only «due» rounds are reviews; the rest are practice. */
enum RoundDeck: string
{
    case Due = 'due';
    case Lesson = 'lesson';
    case Saved = 'saved';
    case Level = 'level';

    public function kind(): RoundKind
    {
        return $this === self::Due ? RoundKind::Review : RoundKind::Practice;
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
