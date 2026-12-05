<?php

namespace App\Support;

use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\Facades\DB;

/**
 * Per-learner figures for the admin users list and its export (D-46), added as sub-selects so a
 * whole page loads in one query: completed lessons, total score, saved words, Leitner cards,
 * last active day and the end of current access (null when not subscribed).
 */
final class LearnerOverview
{
    public const COMPLETED_LESSONS = 'completed_lessons';

    public const TOTAL_SCORE = 'total_score';

    public const SAVED_WORDS = 'saved_words';

    public const LEITNER_CARDS = 'leitner_cards';

    public const LAST_ACTIVE_DAY = 'last_active_day';

    public const ACCESS_ENDS_AT = 'access_ends_at';

    /** @param Builder<User> $users */
    public static function apply(Builder $users): Builder
    {
        $now = now();
        $forUser = fn (string $table) => DB::table($table)->whereColumn("{$table}.user_id", 'users.id');

        return $users->addSelect([
            self::COMPLETED_LESSONS => $forUser('lesson_progress')->whereNotNull('completed_at')->selectRaw('count(*)'),
            self::TOTAL_SCORE => $forUser('score_events')->selectRaw('coalesce(sum(points), 0)'),
            self::SAVED_WORDS => $forUser('saved_items')->selectRaw('count(*)'),
            self::LEITNER_CARDS => $forUser('srs_cards')->selectRaw('count(*)'),
            self::LAST_ACTIVE_DAY => $forUser('activity_days')->selectRaw('max(day)'),
            // Only when access runs now; then the latest end, which includes queued extensions.
            self::ACCESS_ENDS_AT => $forUser('subscriptions')
                ->where('ends_at', '>', $now)
                ->whereExists(fn (QueryBuilder $q) => $q->from('subscriptions as current')
                    ->whereColumn('current.user_id', 'users.id')
                    ->where('current.starts_at', '<=', $now)
                    ->where('current.ends_at', '>', $now))
                ->selectRaw('max(ends_at)'),
        ]);
    }
}
