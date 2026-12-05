<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * The frontend's short JSON keys (src/data: items.json, lessons/l*.json) mapped to the columns of
 * items and lesson_sections. Shared by the content import (G1-06) and the inbox (D-48), whose bot
 * export uses the same format.
 */
final class FrontendContent
{
    private const SECTION_TYPES = ['d' => 'dialogue', 'g' => 'grammar', 'p' => 'passage'];

    /**
     * @param  array<string, mixed>  $d  {a, m, s, e?, pl?, p?}
     * @return array{kind: string, arabic: string, meaning: string, examples: list<string>|null, plural: string|null, verb_pattern: string|null}
     */
    public static function item(array $d): array
    {
        return [
            'kind' => $d['s'],
            'arabic' => $d['a'],
            'meaning' => $d['m'],
            'examples' => empty($d['e']) ? null : array_values($d['e']),
            'plural' => $d['pl'] ?? null,
            'verb_pattern' => $d['p'] ?? null,
        ];
    }

    /**
     * @param  array<string, mixed>  $s  {k: d|g|p, t, g?, lines | html | ar+fa}
     * @return array{type: string, title: string, grammar_cat: int|null, body: array<string, mixed>}
     */
    public static function section(array $s): array
    {
        return [
            'type' => self::SECTION_TYPES[$s['k'] ?? ''] ?? throw new InvalidArgumentException('Unknown section kind '.($s['k'] ?? '(none)')),
            'title' => $s['t'],
            'grammar_cat' => $s['g'] ?? null,
            'body' => match ($s['k']) {
                'd' => ['lines' => $s['lines']],
                'g' => ['html' => $s['html']],
                'p' => ['ar' => $s['ar'], 'fa' => $s['fa']],
            },
        ];
    }
}
