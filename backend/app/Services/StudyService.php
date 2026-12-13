<?php

namespace App\Services;

use App\Enums\ReviewGrade;
use App\Enums\RoundDeck;
use App\Enums\RoundKind;
use App\Enums\ScoreReason;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\ScoreEvent;
use App\Models\SrsCard;
use App\Models\SrsReview;
use App\Models\StudyRound;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Leitner cards, card reviews and study rounds (API.md §3.5; D-20, D-22, D-34).
 * The client only says what happened (know/review/hard, round finished); boxes, due times and
 * points are decided here. Every write runs in a transaction holding the user's row, so two
 * requests of the same user never interleave.
 */
class StudyService
{
    public function __construct(private LeitnerScheduler $scheduler, private ScoreService $score, private ActivityService $activity) {}

    /** Add items to Leitner (box 1, due now); existing cards are left alone. Returns how many were new. */
    public function addCards(User $user, array $publicIds): int
    {
        $ids = Item::whereIn('public_id', array_unique($publicIds))->pluck('id');
        $now = now();

        return SrsCard::insertOrIgnore($ids->map(fn ($id) => [
            'user_id' => $user->id, 'item_id' => $id, 'box' => 1, 'due_at' => $now, 'reviews' => 0,
            'created_at' => $now, 'updated_at' => $now,
        ])->all());
    }

    public function removeCard(User $user, Item $item): void
    {
        SrsCard::where(['user_id' => $user->id, 'item_id' => $item->id])->delete();
    }

    /**
     * One card review. Idempotent by client_event_id: a resent review answers as the first one did.
     *
     * @param  array{client_event_id: string, item: string, grade: string, at: CarbonImmutable, round: array}  $r
     * @return array{card: array, learned: bool, points: int}
     */
    public function review(User $user, array $r, ?Lesson $lesson): array
    {
        return DB::transaction(function () use ($user, $r, $lesson) {
            User::lockFor($user);
            $item = Item::where('public_id', $r['item'])->firstOrFail();

            $done = SrsReview::where(['user_id' => $user->id, 'client_event_id' => $r['client_event_id']])->first();
            if ($done) {
                return $this->answer($user, $item, (int) $done->points);
            }

            $grade = ReviewGrade::from($r['grade']);
            $roundId = $this->round($user, $r['round'], $lesson);
            $card = SrsCard::where(['user_id' => $user->id, 'item_id' => $item->id])->first();
            $before = (int) ($card->box ?? 0);
            [$box, $due] = $this->scheduler->schedule($before, $grade, $r['at']);
            $day = $r['at']->setTimezone(config('learning.timezone'))->toDateString();
            $learnedBox = config('learning.learned_box');

            SrsCard::query()->toBase()->upsert([[
                'user_id' => $user->id, 'item_id' => $item->id, 'box' => $box, 'due_at' => $due,
                'reviews' => (int) ($card->reviews ?? 0) + 1,
                'learned_at' => $card->learned_at ?? ($box >= $learnedBox ? $r['at'] : null),
                'created_at' => $card->created_at ?? now(), 'updated_at' => now(),
            ]], ['user_id', 'item_id'], ['box', 'due_at', 'reviews', 'learned_at', 'updated_at']);

            // "Learned" pays once per word, ever (the once_key makes it so even if the card drops and climbs again).
            $points = $before < $learnedBox && $box >= $learnedBox
                ? $this->score->award($user, ScoreReason::Word, $item->public_id, $day) : 0;

            SrsReview::create([
                'user_id' => $user->id, 'item_id' => $item->id, 'study_round_id' => $roundId,
                'client_event_id' => $r['client_event_id'], 'grade' => $r['grade'],
                'box_before' => $before, 'box_after' => $box, 'points' => $points,
                'reviewed_at' => $r['at'], 'day' => $day, 'created_at' => now(),
            ]);
            $this->activity->recordReview($user->id, $day);
            StudyRound::query()->toBase()->where('id', $roundId)->increment('reviews_count'); // no updated_at touch, as before

            return $this->answer($user, $item, $points);
        });
    }

    /**
     * Finish a round: points once, within the daily cap of its kind (D-34). Repeats answer the same.
     *
     * @return array{points: int, capped: bool, today: array}
     */
    public function finishRound(User $user, string $uuid, LearnerState $state): array
    {
        return DB::transaction(function () use ($user, $uuid, $state) {
            User::lockFor($user);
            $round = StudyRound::where(['user_id' => $user->id, 'uuid' => $uuid])->first();
            if (! $round || $round->reviews_count < 1) {
                throw ValidationException::withMessages(['round' => 'این دور هیچ ارزیابی ثبت‌شده‌ای ندارد.']);
            }

            if ($round->finished_at) {
                $points = (int) $round->points;
            } else {
                $kind = RoundKind::from($round->kind);
                $today = ActivityService::today();
                $used = ScoreEvent::where(['user_id' => $user->id, 'reason' => $kind->reason()->value, 'day' => $today])->count();
                $points = $used < $kind->dailyCap()
                    ? $this->score->award($user, $kind->reason(), $uuid, $today) : 0;
                StudyRound::whereKey($round->id)->update(['finished_at' => now(), 'points' => $points, 'updated_at' => now()]);
            }

            return ['points' => $points, 'capped' => $points === 0, 'today' => $state->roundsToday($user->id)];
        });
    }

    /** The round a review belongs to, created by its first review. A known uuid keeps its first deck. */
    private function round(User $user, array $round, ?Lesson $lesson): int
    {
        $found = StudyRound::where(['user_id' => $user->id, 'uuid' => $round['uuid']])->value('id');
        $deck = RoundDeck::from($round['deck']);

        return $found ?? StudyRound::create([
            'user_id' => $user->id,
            'uuid' => $round['uuid'],
            'deck' => $deck->value,
            'kind' => $deck->kind()->value,
            'lesson_id' => $lesson?->id,
            'level_number' => $deck === RoundDeck::Level ? $round['level'] : null,
        ])->id;
    }

    private function answer(User $user, Item $item, int $points): array
    {
        $card = SrsCard::where(['user_id' => $user->id, 'item_id' => $item->id])->first();

        return [
            'card' => $card ? [
                'b' => (int) $card->box,
                'd' => $card->due_at->utc()->toIso8601ZuluString(),
                'r' => (int) $card->reviews,
            ] : null, // removed from Leitner since
            'learned' => $points > 0,
            'points' => $points,
        ];
    }
}
