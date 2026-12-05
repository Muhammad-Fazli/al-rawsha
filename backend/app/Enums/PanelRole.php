<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/**
 * Who may enter the admin panel (D-42). A user with no panel role is an ordinary learner.
 * Admin: everything. Native: reads all content and proposes corrections for an admin to approve.
 */
enum PanelRole: string implements HasLabel
{
    case Admin = 'admin';
    case Native = 'native';

    public function getLabel(): string
    {
        return match ($this) {
            self::Admin => 'مدیر کل',
            self::Native => 'نیتیو',
        };
    }

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
