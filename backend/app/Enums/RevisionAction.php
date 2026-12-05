<?php

namespace App\Enums;

use Filament\Support\Contracts\HasLabel;

/** What happened to a piece of content, for its change history (D-43). */
enum RevisionAction: string implements HasLabel
{
    case Created = 'created';
    case Updated = 'updated';
    case DraftSaved = 'draft_saved';
    case DraftDiscarded = 'draft_discarded';
    case Published = 'published';
    case Hidden = 'hidden';
    case Restored = 'restored';
    case Reordered = 'reordered';

    public function getLabel(): string
    {
        return match ($this) {
            self::Created => 'ساخته شد',
            self::Updated => 'ویرایش شد',
            self::DraftSaved => 'پیش‌نویس ذخیره شد',
            self::DraftDiscarded => 'پیش‌نویس دور ریخته شد',
            self::Published => 'منتشر شد',
            self::Hidden => 'پنهان شد',
            self::Restored => 'برگردانده شد',
            self::Reordered => 'ترتیب عوض شد',
        };
    }
}
