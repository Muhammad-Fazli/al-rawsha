<?php

namespace App\Services;

use App\Models\Item;
use App\Models\Lesson;
use App\Models\User;
use App\Support\TextNorm;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** The lesson quiz (API.md §3.7): the server grades, the client only sends the choices. */
class QuizService
{
    public const MAX_QUESTIONS = 20;

    public function __construct(private ScoreService $score) {}

    /**
     * @param  list<array{item: string, dir: string, choice: string}>  $answers
     * @return array{score: int, correct: int, total: int, passed: bool, best: int, points: int, wrong: list<string>}
     */
    public function grade(User $user, Lesson $lesson, string $eventId, array $answers): array
    {
        return DB::transaction(function () use ($user, $lesson, $eventId, $answers) {
            $done = DB::table('quiz_results')->where(['user_id' => $user->id, 'client_event_id' => $eventId])->first();
            if ($done) {
                return $this->answer($user, $lesson, $done, 0);
            }

            $this->validateSet($lesson, $answers);
            $items = Item::whereIn('public_id', array_column($answers, 'item'))->get()->keyBy('public_id');

            $wrong = [];
            $correct = 0;
            foreach ($answers as $a) {
                $item = $items[$a['item']];
                $expected = $a['dir'] === 'ar_fa' ? $item->meaning : $item->arabic;
                if (TextNorm::of($a['choice']) === TextNorm::of($expected)) {
                    $correct++;
                } else {
                    $wrong[] = $item->public_id;
                }
            }

            $total = count($answers);
            $score = (int) round($correct / $total * 100);
            $day = ActivityService::today();
            DB::table('quiz_results')->insert([
                'user_id' => $user->id, 'lesson_id' => $lesson->id, 'client_event_id' => $eventId,
                'score' => $score, 'correct' => $correct, 'total' => $total, 'source' => 'app',
                'wrong_items' => json_encode($wrong), 'created_at' => now(),
            ]);
            $row = DB::table('quiz_results')->where(['user_id' => $user->id, 'client_event_id' => $eventId])->first();
            $points = $score >= config('learning.quiz_pass') ? $this->firstPass($user, $lesson, $day) : 0;
            DB::table('activity_days')->insertOrIgnore(['user_id' => $user->id, 'day' => $day, 'reviews' => 0]);

            return $this->answer($user, $lesson, $row, $points);
        });
    }

    /** Points once per lesson, on the first passing quiz (the once_key does the rest). */
    private function firstPass(User $user, Lesson $lesson, string $day): int
    {
        return $this->score->award($user, 'quiz', "quiz:{$lesson->key()}", $day);
    }

    /** Exactly min(20, items of the lesson) distinct questions, all from this lesson. */
    private function validateSet(Lesson $lesson, array $answers): void
    {
        $ids = array_column($answers, 'item');
        if (count(array_unique($ids)) !== count($ids)) {
            throw ValidationException::withMessages(['answers' => 'هر واژه فقط یک بار می‌تواند در آزمون باشد.']);
        }
        $expected = min(self::MAX_QUESTIONS, $lesson->items()->count());
        if (count($answers) !== $expected) {
            throw ValidationException::withMessages(['answers' => "تعداد پاسخ‌ها باید {$expected} باشد."]);
        }
        $inLesson = Item::whereIn('public_id', $ids)->where('lesson_id', $lesson->id)->count();
        if ($inLesson !== count($ids)) {
            throw ValidationException::withMessages(['answers' => 'همه‌ی واژه‌ها باید از همین درس باشند.']);
        }
    }

    private function answer(User $user, Lesson $lesson, object $row, int $points): array
    {
        $best = (int) DB::table('quiz_results')->where(['user_id' => $user->id, 'lesson_id' => $lesson->id])->max('score');

        return [
            'score' => (int) $row->score,
            'correct' => (int) $row->correct,
            'total' => (int) $row->total,
            'passed' => (int) $row->score >= config('learning.quiz_pass'),
            'best' => $best,
            'points' => $points,
            'wrong' => json_decode($row->wrong_items ?? '[]', true),
        ];
    }
}
