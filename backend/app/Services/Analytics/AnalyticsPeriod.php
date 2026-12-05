<?php

namespace App\Services\Analytics;

use Carbon\CarbonImmutable;
use Carbon\CarbonPeriod;
use InvalidArgumentException;

/**
 * The last N Tehran days, today included (D-21, D-47). Days are "Y-m-d" strings in the
 * learning timezone, matching activity_days.day and srs_reviews.day.
 */
final readonly class AnalyticsPeriod
{
    /** First moment of the first day, in UTC, for timestamp columns. */
    public CarbonImmutable $start;

    public string $firstDay;

    public string $lastDay;

    private function __construct(public int $length)
    {
        $today = CarbonImmutable::now(config('learning.timezone'))->startOfDay();
        $first = $today->subDays($length - 1);

        $this->start = $first->utc();
        $this->firstDay = $first->toDateString();
        $this->lastDay = $today->toDateString();
    }

    /** One of the configured lengths (config admin.analytics.periods). */
    public static function lastDays(int $length): self
    {
        if (! in_array($length, self::lengths(), true)) {
            throw new InvalidArgumentException("Unsupported analytics period: {$length} days.");
        }

        return new self($length);
    }

    public static function default(): self
    {
        return self::lastDays(config('admin.analytics.default_period'));
    }

    /** @return list<int> */
    public static function lengths(): array
    {
        return config('admin.analytics.periods');
    }

    /** @return list<string> every day of the period, oldest first */
    public function days(): array
    {
        return array_map(
            fn ($day) => $day->toDateString(),
            CarbonPeriod::create($this->firstDay, $this->lastDay)->toArray(),
        );
    }

    /** The Tehran day of a stored (UTC) moment. */
    public static function dayOf(string|\DateTimeInterface $moment): string
    {
        return CarbonImmutable::parse($moment)->setTimezone(config('learning.timezone'))->toDateString();
    }
}
