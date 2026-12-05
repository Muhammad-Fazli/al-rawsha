<?php

namespace App\Filament\Support;

use App\Models\User;
use App\Support\LearnerOverview;
use App\Support\Shamsi;

/** Persian labels for learners in the panel. Records come from UserResource, so they carry the LearnerOverview columns. */
final class LearnerLabels
{
    /** Navigation group of the learner and plan screens. */
    public const GROUP = 'کاربران و اشتراک';

    /** First and last name, falling back to the account name. */
    public static function name(User $learner): string
    {
        return trim($learner->first_name.' '.$learner->last_name) ?: (string) $learner->name;
    }

    /** "استان، شهر"; relations must be loaded. */
    public static function location(User $learner): ?string
    {
        return collect([$learner->province?->name, $learner->city?->name])->filter()->join('، ') ?: null;
    }

    public static function access(User $learner): string
    {
        $endsAt = $learner->getAttribute(LearnerOverview::ACCESS_ENDS_AT);

        return $endsAt ? 'فعال تا '.Format::moment($endsAt, Shamsi::DATE) : 'بدون اشتراک';
    }

    public static function accessColor(User $learner): string
    {
        return $learner->getAttribute(LearnerOverview::ACCESS_ENDS_AT) ? 'success' : 'gray';
    }
}
