<?php

namespace App\Services;

use App\Enums\QuizSource;
use App\Enums\ScoreReason;
use App\Models\ActivityDay;
use App\Models\LessonProgress;
use App\Models\LocalImport;
use App\Models\QuizResult;
use App\Models\SavedItem;
use App\Models\SrsCard;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * One-time merge of a device's local data into the account (D-11, API.md §3.8).
 * Union of saved words, finished lessons and active days; the newest "last lesson"; per card the
 * one with more reviews (tie → higher box); local settings only on the account's first import.
 * Points are rebuilt from the merged data with the usual once_keys, so nothing is counted twice.
 * Re-sending the same import_id returns the first result without touching anything.
 */
class LocalImportService
{
    private int $skipped = 0;

    public function __construct(private ScoreService $score) {}

    public function import(User $user, array $data): array
    {
        return DB::transaction(function () use ($user, $data) {
            User::lockFor($user); // one import per user at a time
            $done = LocalImport::where(['user_id' => $user->id, 'import_id' => $data['import_id']])->value('summary');
            if ($done) {
                return $done;
            }
            $first = ! LocalImport::where('user_id', $user->id)->exists();
            $this->skipped = 0;

            $summary = [
                'saved' => $this->saved($user, $data['saved'] ?? []),
                'cards' => $this->cards($user, $data['cards'] ?? []),
                'lessons_done' => $this->progress($user, $data['progress'] ?? []),
                'quiz' => $this->quiz($user, $data['quiz']['best'] ?? []),
                'days' => $this->days($user, $data['activity'] ?? []),
            ];
            if ($first) {
                $this->prefs($user, $data['prefs'] ?? []);
            }
            $this->rebuildScore($user);
            $summary += ['skipped' => $this->skipped, 'score' => $this->score->total($user)];

            LocalImport::create(['user_id' => $user->id, 'import_id' => $data['import_id'], 'summary' => $summary]);

            return $summary;
        });
    }

    private function saved(User $user, array $ids): int
    {
        $items = $this->itemIds($ids);
        SavedItem::insertOrIgnore(array_map(
            fn ($id) => ['user_id' => $user->id, 'item_id' => $id, 'created_at' => now()], array_values($items),
        ));

        return count($items);
    }

    private function cards(User $user, array $cards): int
    {
        $items = $this->itemIds(array_keys($cards));
        $existing = SrsCard::where('user_id', $user->id)->whereIn('item_id', $items)->get()->keyBy('item_id');
        $rows = [];
        foreach ($items as $pid => $itemId) {
            $c = $cards[$pid];
            $box = max(1, min((int) config('learning.boxes'), (int) ($c['b'] ?? 1)));
            $reviews = max(0, (int) ($c['r'] ?? 0));
            $old = $existing[$itemId] ?? null;
            if ($old && ((int) $old->reviews > $reviews || ((int) $old->reviews === $reviews && (int) $old->box >= $box))) {
                continue; // the server's card wins
            }
            $learned = $box >= config('learning.learned_box') ? ($old?->learned_at ?? now()) : null;
            $rows[] = ['user_id' => $user->id, 'item_id' => $itemId, 'box' => $box, 'reviews' => $reviews,
                'due_at' => $this->due($c['d'] ?? null), 'learned_at' => $learned,
                'created_at' => now(), 'updated_at' => now()];
        }
        foreach (array_chunk($rows, 500) as $chunk) {
            SrsCard::query()->toBase()->upsert($chunk, ['user_id', 'item_id'], ['box', 'reviews', 'due_at', 'learned_at', 'updated_at']);
        }

        return count($items);
    }

    /** Visited ∪ done ∪ last lesson. Returns the number of finished lessons accepted. */
    private function progress(User $user, array $p): int
    {
        $last = $p['last'] ?? null;
        $lastKey = is_array($last) && isset($last['l'], $last['h']) ? $last['l'].'-'.$last['h'] : null;
        $done = $this->lessonIds($p['done'] ?? []);
        $all = $this->lessonIds(array_merge($p['visited'] ?? [], array_keys($done), $lastKey ? [$lastKey] : []));

        $existing = LessonProgress::where('user_id', $user->id)->whereIn('lesson_id', array_values($all))->get()->keyBy('lesson_id');
        $rows = [];
        foreach ($all as $key => $lessonId) {
            $row = $existing[$lessonId] ?? null;
            $lastOpened = $row?->last_opened_at;
            $section = $row?->last_section ?? 0;
            $at = $key === $lastKey ? $this->time($last['at'] ?? null) : null;
            if ($at && (! $lastOpened || $at->gt($lastOpened))) {
                [$lastOpened, $section] = [$at, max(0, (int) ($last['s'] ?? 0))];
            }
            $rows[] = ['user_id' => $user->id, 'lesson_id' => $lessonId, 'last_section' => $section, 'last_opened_at' => $lastOpened,
                'completed_at' => $row?->completed_at ?? (isset($done[$key]) ? now() : null),
                'created_at' => $row?->created_at ?? now(), 'updated_at' => now()];
        }
        foreach (array_chunk($rows, 500) as $chunk) {
            LessonProgress::query()->toBase()->upsert($chunk, ['user_id', 'lesson_id'], ['last_section', 'last_opened_at', 'completed_at', 'updated_at']);
        }

        return count($done);
    }

    private function quiz(User $user, array $best): int
    {
        $lessons = $this->lessonIds(array_keys($best));
        $rows = [];
        foreach ($lessons as $key => $lessonId) {
            $rows[] = ['user_id' => $user->id, 'lesson_id' => $lessonId,
                'client_event_id' => (string) Str::uuid(), 'score' => max(0, min(100, (int) $best[$key])),
                'source' => QuizSource::Import->value, 'created_at' => now()];
        }
        foreach (array_chunk($rows, 500) as $chunk) {
            QuizResult::query()->toBase()->insert($chunk);
        }

        return count($lessons);
    }

    private function days(User $user, array $days): int
    {
        $tomorrow = CarbonImmutable::now(config('learning.timezone'))->addDay()->toDateString();
        $n = 0;
        foreach ($days as $day => $reviews) {
            if (! preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $day) || $day > $tomorrow || ! strtotime($day)) {
                $this->skipped++;

                continue;
            }
            $old = ActivityDay::where(['user_id' => $user->id, 'day' => $day])->value('reviews');
            ActivityDay::query()->toBase()->upsert(
                [['user_id' => $user->id, 'day' => $day, 'reviews' => max((int) $old, min(65535, max(0, (int) $reviews)))]],
                ['user_id', 'day'], ['reviews'],
            );
            $n++;
        }

        return $n;
    }

    private function prefs(User $user, array $prefs): void
    {
        $settings = array_filter([
            'theme' => in_array($prefs['theme'] ?? null, ['system', 'light', 'dark'], true) ? $prefs['theme'] : null,
            'showFa' => is_bool($prefs['showFa'] ?? null) ? $prefs['showFa'] : null,
        ], fn ($v) => $v !== null);
        $user->settings = [...($user->settings ?? []), ...$settings];
        if (in_array($prefs['avatar'] ?? null, config('learning.avatars'), true)) {
            $user->avatar = $prefs['avatar'];
        }
        $user->save();
    }

    private function rebuildScore(User $user): void
    {
        $keys = fn ($q) => $q->join('lessons', 'lessons.id', '=', 'lesson_id')->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->selectRaw("CONCAT(levels.number, '-', lessons.number) as k")->distinct()->pluck('k');

        foreach ($keys(LessonProgress::where('user_id', $user->id)->whereNotNull('completed_at')) as $k) {
            $this->score->award($user, ScoreReason::Lesson, $k);
        }
        foreach ($keys(QuizResult::where('user_id', $user->id)->where('score', '>=', config('learning.quiz_pass'))) as $k) {
            $this->score->award($user, ScoreReason::Quiz, $k);
        }
        $learned = SrsCard::where('srs_cards.user_id', $user->id)->where('box', '>=', config('learning.learned_box'))
            ->join('items', 'items.id', '=', 'srs_cards.item_id')->pluck('items.public_id');
        foreach ($learned as $pid) {
            $this->score->award($user, ScoreReason::Word, $pid);
        }
    }

    /** @return array<string, int> public_id => item id (unknown ids are counted as skipped) */
    private function itemIds(array $publicIds): array
    {
        $publicIds = array_values(array_unique(array_filter($publicIds, 'is_string')));
        $found = [];
        foreach (array_chunk($publicIds, 1000) as $chunk) {
            $found += DB::table('items')->whereIn('public_id', $chunk)->pluck('id', 'public_id')->all();
        }
        $this->skipped += count($publicIds) - count($found);

        return $found;
    }

    /** @return array<string, int> "l-h" => lesson id (unknown keys are counted as skipped) */
    private function lessonIds(array $keys): array
    {
        $keys = array_values(array_unique(array_filter($keys, fn ($k) => is_string($k) && preg_match('/^\d{1,2}-\d{1,2}$/', $k))));
        $all = DB::table('lessons')->join('levels', 'levels.id', '=', 'lessons.level_id')
            ->selectRaw("CONCAT(levels.number, '-', lessons.number) as k, lessons.id")->pluck('id', 'k');
        $found = Arr::only($all->all(), $keys);
        $this->skipped += count($keys) - count($found);

        return $found;
    }

    /** A card's next review (epoch ms) may be in the future, but not more than a year ahead. */
    private function due(mixed $ms): CarbonImmutable
    {
        $t = is_numeric($ms) && $ms > 0 ? CarbonImmutable::createFromTimestampMs((int) $ms, 'UTC') : CarbonImmutable::now('UTC');

        return $t->min(CarbonImmutable::now('UTC')->addYear());
    }

    /** Local timestamps are epoch milliseconds; anything in the future is clamped to now. */
    private function time(mixed $ms): ?CarbonImmutable
    {
        if (! is_numeric($ms) || $ms <= 0) {
            return null;
        }
        $t = CarbonImmutable::createFromTimestampMs((int) $ms, 'UTC');

        return $t->isFuture() ? CarbonImmutable::now('UTC') : $t;
    }
}
