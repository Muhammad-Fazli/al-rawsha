<?php

namespace App\Services;

use App\Enums\ScoreReason;
use App\Models\LessonProgress;
use App\Models\SavedItem;
use App\Models\ScoreEvent;
use App\Models\SrsCard;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** Read side of a learner's data: the /me stats and the full /me/state snapshot (API.md §3.3). */
class LearnerState
{
    public function __construct(private ActivityService $activity, private ScoreService $score) {}

    public function stats(User $user): array
    {
        $cards = SrsCard::where('user_id', $user->id);
        $total = $this->score->total($user);
        $next = (clone $cards)->where('due_at', '>', now())->min('due_at');

        return [
            'score' => $total,
            'stage' => ScoreService::stage($total),
            'streak' => $this->activity->streak($user),
            'learned' => (clone $cards)->where('box', '>=', config('learning.learned_box'))->count(),
            'due' => (clone $cards)->where('due_at', '<=', now())->count(),
            'next_due_at' => $next ? CarbonImmutable::parse($next)->toIso8601ZuluString() : null,
            'active_today' => $this->activity->isActiveToday($user),
            'lessons_done' => LessonProgress::where('user_id', $user->id)->whereNotNull('completed_at')->count(),
            'saved' => SavedItem::where('user_id', $user->id)->count(),
        ];
    }

    public function state(User $user): array
    {
        $uid = $user->id;
        $lessonKey = DB::raw("CONCAT(levels.number, '-', lessons.number) as k");
        $progress = DB::table('lesson_progress')->where('lesson_progress.user_id', $uid)
            ->join('lessons', 'lessons.id', '=', 'lesson_progress.lesson_id')
            ->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->get([$lessonKey, 'lesson_progress.last_section', 'lesson_progress.last_opened_at', 'lesson_progress.completed_at']);
        $last = $progress->whereNotNull('last_opened_at')->sortByDesc('last_opened_at')->first();

        return [
            'saved' => DB::table('saved_items')->where('saved_items.user_id', $uid)
                ->join('items', 'items.id', '=', 'saved_items.item_id')->orderBy('saved_items.created_at')->orderBy('saved_items.item_id')->pluck('items.public_id'),
            'recent' => DB::table('recent_items')->where('recent_items.user_id', $uid)
                ->join('items', 'items.id', '=', 'recent_items.item_id')->orderByDesc('recent_items.viewed_at')->orderByDesc('recent_items.item_id')->pluck('items.public_id'),
            'cards' => (object) DB::table('srs_cards')->where('srs_cards.user_id', $uid)
                ->join('items', 'items.id', '=', 'srs_cards.item_id')
                ->get(['items.public_id', 'box', 'due_at', 'reviews'])
                ->mapWithKeys(fn ($c) => [$c->public_id => ['b' => $c->box, 'd' => $this->iso($c->due_at), 'r' => $c->reviews]])->all(),
            'progress' => [
                'last' => $last ? ['key' => $last->k, 's' => $last->last_section, 'at' => $this->iso($last->last_opened_at)] : null,
                'visited' => $progress->pluck('k')->values(),
                'done' => $progress->whereNotNull('completed_at')->pluck('k')->values(),
            ],
            'quiz' => ['best' => (object) DB::table('quiz_results')->where('quiz_results.user_id', $uid)
                ->join('lessons', 'lessons.id', '=', 'quiz_results.lesson_id')
                ->join('levels', 'levels.id', '=', 'lessons.level_id')
                ->groupBy('k')->selectRaw("CONCAT(levels.number, '-', lessons.number) as k, MAX(score) as best")
                ->pluck('best', 'k')->map(fn ($v) => (int) $v)->all()],
            'activity' => (object) DB::table('activity_days')->where('user_id', $uid)
                ->where('day', '>=', CarbonImmutable::now(config('learning.timezone'))->subDays((int) config('learning.activity_window_days') - 1)->toDateString())
                ->orderBy('day')->pluck('reviews', 'day')->map(fn ($v) => (int) $v)->all(),
            'score' => ['total' => $this->score->total($user), 'today' => $this->roundsToday($uid)],
        ];
    }

    /** Scored review and practice rounds today (Tehran day), for the daily cap (D-34). */
    public function roundsToday(int $uid): array
    {
        $counts = ScoreEvent::where(['user_id' => $uid, 'day' => ActivityService::today()])
            ->whereIn('reason', [ScoreReason::ReviewRound->value, ScoreReason::PracticeRound->value])->groupBy('reason')
            ->selectRaw('reason, COUNT(*) as n')->pluck('n', 'reason');

        return [
            'review_rounds' => (int) ($counts[ScoreReason::ReviewRound->value] ?? 0),
            'practice_rounds' => (int) ($counts[ScoreReason::PracticeRound->value] ?? 0),
        ];
    }

    private function iso(?string $time): ?string
    {
        return $time ? CarbonImmutable::parse($time, 'UTC')->toIso8601ZuluString() : null;
    }
}
