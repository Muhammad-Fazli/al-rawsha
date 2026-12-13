<?php

namespace App\Services\Analytics;

use App\Models\Item;
use App\Models\Lesson;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Figures for the admin analytics dashboard (D-47), read from data the app already stores: no
 * extra tracking. Only learners count (users without a panel role). A learner is active on a day
 * when activity_days has a row for it: a Leitner review, a lesson open or a quiz (Tehran day).
 */
final class LearnerAnalytics
{
    /** Windows of the "active learners" figures, in days, today included. */
    public const ACTIVE_WINDOWS = [1, 7, 30];

    /**
     * Headline figures: signups and Leitner reviews in the period; active learners per window of
     * ACTIVE_WINDOWS (keyed by its length) and subscribers, as of now.
     *
     * @return array{new_learners: int, active: array<int, int>, active_subscribers: int, reviews: int}
     */
    public function summary(AnalyticsPeriod $period): array
    {
        $today = CarbonImmutable::now(config('learning.timezone'));
        $now = now();

        return [
            'new_learners' => $this->learners()->where('created_at', '>=', $period->start)->count(),
            'active' => collect(self::ACTIVE_WINDOWS)->mapWithKeys(fn (int $days) => [
                $days => $this->forLearners('activity_days')
                    ->where('day', '>=', $today->subDays($days - 1)->toDateString())
                    ->distinct()->count('user_id'),
            ])->all(),
            'active_subscribers' => $this->forLearners('subscriptions')
                ->where('starts_at', '<=', $now)->where('ends_at', '>', $now)
                ->distinct()->count('user_id'),
            'reviews' => $this->forLearners('srs_reviews')->where('day', '>=', $period->firstDay)->count(),
        ];
    }

    /** @return array<string, array{new_learners: int, active: int}> keyed by Tehran day, oldest first, every day present */
    public function daily(AnalyticsPeriod $period): array
    {
        $signups = $this->learners()->where('created_at', '>=', $period->start)->pluck('created_at')
            ->countBy(fn ($moment) => AnalyticsPeriod::dayOf($moment));
        $active = $this->forLearners('activity_days')->where('day', '>=', $period->firstDay)
            ->groupBy('day')->selectRaw('day, count(*) as learners')->pluck('learners', 'day');

        return collect($period->days())->mapWithKeys(fn (string $day) => [$day => [
            'new_learners' => (int) ($signups[$day] ?? 0),
            'active' => (int) ($active[$day] ?? 0),
        ]])->all();
    }

    /**
     * Every lesson in course order with cumulative figures (since the start, D-47): learners who
     * opened it, learners who completed it, quizzes taken and their average score.
     *
     * @return Collection<int, Lesson> with opened, completed, quizzes and quiz_average attributes
     */
    public function lessons(): Collection
    {
        $forLesson = fn (string $table) => $this->forLearners($table)->whereColumn("{$table}.lesson_id", 'lessons.id');

        return Lesson::query()
            ->with('level')
            ->select('lessons.*')
            ->addSelect([
                'opened' => $forLesson('lesson_progress')->selectRaw('count(*)'),
                'completed' => $forLesson('lesson_progress')->whereNotNull('completed_at')->selectRaw('count(*)'),
                'quizzes' => $forLesson('quiz_results')->selectRaw('count(*)'),
                'quiz_average' => $forLesson('quiz_results')->selectRaw('round(avg(score))'),
            ])
            ->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->orderBy('levels.number')->orderBy('lessons.position')
            ->get();
    }

    /**
     * Words learners struggle with in the period: "hard" grades in Leitner plus wrong quiz
     * answers, most first.
     *
     * @return Collection<int, Item> with hard_grades, quiz_mistakes and struggles attributes
     */
    public function hardWords(AnalyticsPeriod $period): Collection
    {
        $hard = $this->forLearners('srs_reviews')->where('grade', 'hard')->where('day', '>=', $period->firstDay)
            ->groupBy('item_id')->selectRaw('item_id, count(*) as grades')->pluck('grades', 'item_id');

        // wrong_items holds public ids as JSON; MariaDB 10.4 has no JSON_TABLE, so count here.
        $mistakes = $this->forLearners('quiz_results')->where('created_at', '>=', $period->start)
            ->whereNotNull('wrong_items')->pluck('wrong_items')
            ->flatMap(fn (string $ids) => json_decode($ids, true) ?? [])
            ->countBy();

        $items = Item::query()->with('lesson.level', 'level')
            ->where(fn ($q) => $q->whereIn('id', $hard->keys())->orWhereIn('public_id', $mistakes->keys()))
            ->get();

        return $items
            ->each(function (Item $item) use ($hard, $mistakes) {
                $item->hard_grades = (int) ($hard[$item->id] ?? 0);
                $item->quiz_mistakes = (int) ($mistakes[$item->public_id] ?? 0);
                $item->struggles = $item->hard_grades + $item->quiz_mistakes;
            })
            ->sortByDesc('struggles')
            ->take(config('admin.analytics.top_words'))
            ->values();
    }

    /**
     * The words saved by the most learners, since the start.
     *
     * @return Collection<int, Item> with a saved_by attribute
     */
    public function mostSavedWords(): Collection
    {
        return Item::query()->with('lesson.level', 'level')
            ->select('items.*')
            ->selectSub($this->forLearners('saved_items')->whereColumn('saved_items.item_id', 'items.id')->selectRaw('count(*)'), 'saved_by')
            ->whereIn('id', $this->forLearners('saved_items')->select('item_id'))
            ->orderByDesc('saved_by')
            ->limit(config('admin.analytics.top_words'))
            ->get();
    }

    private function learners(): Builder
    {
        return User::query()->learners()->toBase();
    }

    /** Rows of a per-user table that belong to learners. */
    private function forLearners(string $table): Builder
    {
        return DB::table($table)->whereIn("{$table}.user_id", $this->learners()->select('id'));
    }
}
