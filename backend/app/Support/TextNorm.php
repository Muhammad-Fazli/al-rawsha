<?php

namespace App\Support;

/**
 * Tolerant comparison of Arabic/Persian answers. Mirrors src/lib/text.js `norm()` exactly,
 * so a quiz answer that the app accepts is also accepted by the server (API.md §3.7).
 */
final class TextNorm
{
    public static function of(string $s): string
    {
        $s = preg_replace('/[\x{064B}-\x{0652}\x{0670}\x{0640}\x{200C}\x{200E}\x{200F}]/u', '', $s);
        $s = strtr($s, [
            "\u{064A}" => "\u{06CC}", // ي → ی
            "\u{0649}" => "\u{06CC}", // ى → ی
            "\u{0643}" => "\u{06A9}", // ك → ک
            "\u{0623}" => "\u{0627}", // أ → ا
            "\u{0625}" => "\u{0627}", // إ → ا
            "\u{0622}" => "\u{0627}", // آ → ا
            "\u{0671}" => "\u{0627}", // ٱ → ا
            "\u{0629}" => "\u{0647}", // ة → ه
            "\u{0624}" => "\u{0648}", // ؤ → و
            "\u{0626}" => "\u{06CC}", // ئ → ی
        ]);
        $s = preg_replace('/\s+/u', ' ', $s);

        return trim(mb_strtolower($s));
    }
}
