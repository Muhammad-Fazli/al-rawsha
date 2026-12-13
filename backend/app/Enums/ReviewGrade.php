<?php

namespace App\Enums;

/** How a Leitner review went, as the client reports it (D-22). */
enum ReviewGrade: string
{
    case Know = 'know';
    case Review = 'review';
    case Hard = 'hard';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
