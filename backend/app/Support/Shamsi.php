<?php

namespace App\Support;

use DateTimeInterface;
use IntlDateFormatter;

/** The Solar Hijri (Shamsi) calendar, via PHP intl (D-39), in the app's Tehran timezone. */
class Shamsi
{
    public const DATE = 'yyyy/MM/dd';

    public const DATE_TIME = 'yyyy/MM/dd HH:mm';

    public static function year(?int $timestamp = null): int
    {
        return (int) self::formatter('y')->format($timestamp ?? time());
    }

    /** E.g. "1405/09/14 18:30" (Latin digits; the panel font shows Persian digits). Null stays null. */
    public static function format(?DateTimeInterface $moment, string $pattern = self::DATE_TIME): ?string
    {
        return $moment ? self::formatter($pattern)->format($moment) : null;
    }

    private static function formatter(string $pattern): IntlDateFormatter
    {
        return new IntlDateFormatter('en_US@calendar=persian', IntlDateFormatter::NONE, IntlDateFormatter::NONE,
            config('learning.timezone'), IntlDateFormatter::TRADITIONAL, $pattern);
    }

    /** Age in whole years from a Shamsi birth year (may be one year high before the birthday). */
    public static function age(?int $birthYear): ?int
    {
        return $birthYear ? self::year() - $birthYear : null;
    }
}
