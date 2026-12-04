<?php

namespace App\Support;

/** Iranian mobile numbers (D-19), normalised exactly like the login UI does. */
class Phone
{
    public const PATTERN = '/^09\d{9}$/';

    /** Persian/Arabic digits → Latin; drop spaces/dashes; +98 / 0098 / 98 / 9xxxxxxxxx → 09xxxxxxxxx. */
    public static function normalize(?string $raw): string
    {
        $d = strtr((string) $raw, [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4', '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4', '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);
        $d = preg_replace('/[^\d+]/', '', $d);

        return match (true) {
            str_starts_with($d, '+98') => '0'.substr($d, 3),
            str_starts_with($d, '0098') => '0'.substr($d, 4),
            str_starts_with($d, '98') && strlen($d) === 12 => '0'.substr($d, 2),
            str_starts_with($d, '9') && strlen($d) === 10 => '0'.$d,
            default => $d,
        };
    }

    /** Latin digits only (for the code field). */
    public static function digits(?string $raw): string
    {
        return preg_replace('/\D/', '', self::normalize($raw));
    }
}
