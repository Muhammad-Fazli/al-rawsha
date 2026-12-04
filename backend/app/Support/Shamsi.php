<?php

namespace App\Support;

use IntlDateFormatter;

/** The Solar Hijri (Shamsi) calendar year, via PHP intl (D-39). */
class Shamsi
{
    public static function year(?int $timestamp = null): int
    {
        $f = new IntlDateFormatter('en_US@calendar=persian', IntlDateFormatter::NONE, IntlDateFormatter::NONE,
            config('learning.timezone'), IntlDateFormatter::TRADITIONAL, 'y');

        return (int) $f->format($timestamp ?? time());
    }

    /** Age in whole years from a Shamsi birth year (may be one year high before the birthday). */
    public static function age(?int $birthYear): ?int
    {
        return $birthYear ? self::year() - $birthYear : null;
    }
}
