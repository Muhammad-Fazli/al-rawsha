<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/** Where a subscription came from (`subscriptions.source`); payment is not built yet, so only the admin. */
enum SubscriptionSource: string implements HasLabel
{
    case Admin = 'admin';

    public function getLabel(): string
    {
        return match ($this) {
            self::Admin => 'مدیر',
        };
    }
}
