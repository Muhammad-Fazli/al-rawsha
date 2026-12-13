<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/** What an item is: a word, an idiom, a sentence or a verb (stored as these values in `items.kind`). */
enum ItemKind: string implements HasLabel
{
    case Word = 'word';
    case Idiom = 'idiom';
    case Sentence = 'sentence';
    case Verb = 'verb';

    public function getLabel(): string
    {
        return match ($this) {
            self::Word => 'کلمه',
            self::Idiom => 'اصطلاح',
            self::Sentence => 'جمله',
            self::Verb => 'فعل',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
