<?php

namespace App\Filament\Support;

use App\Support\Shamsi;
use DateTimeInterface;
use Illuminate\Support\Carbon;

/** Display formats of the panel: Shamsi dates (Tehran time) and toman amounts. */
final class Format
{
    /** Accepts a moment or a raw database string, as sub-select columns arrive as strings. Null stays null. */
    public static function moment(DateTimeInterface|string|null $moment, string $pattern = Shamsi::DATE_TIME): ?string
    {
        return Shamsi::format(is_string($moment) ? Carbon::parse($moment) : $moment, $pattern);
    }

    /** "300,000 تومان"; a missing price shows a dash. */
    public static function toman(?int $amount): string
    {
        return $amount === null ? '—' : number_format($amount).' تومان';
    }
}
