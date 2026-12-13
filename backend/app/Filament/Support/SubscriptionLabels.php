<?php

namespace App\Filament\Support;

use App\Enums\SubscriptionSource;
use App\Models\Plan;
use App\Models\Subscription;

/** Persian labels for plans and subscription rows in the panel. */
final class SubscriptionLabels
{
    /** "یک‌ماهه — 30 روز — 300,000 تومان" (the price is left out when the plan has none). */
    public static function plan(Plan $plan): string
    {
        return collect([$plan->name, $plan->duration_days.' روز', $plan->price_toman === null ? null : Format::toman($plan->price_toman)])
            ->filter()->join(' — ');
    }

    public static function source(string $source): string
    {
        return SubscriptionSource::tryFrom($source)?->getLabel() ?? $source;
    }

    /** Label and badge colour of each status key. */
    private const STATUSES = [
        'revoked' => ['لغو شده', 'danger'],
        'queued' => ['در صف', 'info'],
        'active' => ['فعال', 'success'],
        'ended' => ['تمام‌شده', 'gray'],
    ];

    public static function status(Subscription $subscription): string
    {
        return self::STATUSES[self::statusKey($subscription)][0];
    }

    public static function statusColor(Subscription $subscription): string
    {
        return self::STATUSES[self::statusKey($subscription)][1];
    }

    private static function statusKey(Subscription $subscription): string
    {
        return match (true) {
            $subscription->revoked_at !== null => 'revoked',
            $subscription->starts_at->isFuture() => 'queued',
            $subscription->ends_at->isFuture() => 'active',
            default => 'ended',
        };
    }
}
