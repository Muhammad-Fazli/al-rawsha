<?php

namespace App\Services;

use App\Enums\ItemKind;
use App\Enums\LessonStep;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Support\Facades\Gate;

/** What each step of a lesson means for a viewer (API.md §2): free, subscribed, locked or hidden. */
class LessonAccess
{
    /** @return list<array{step: string, access: string, reason?: string}> */
    public function steps(?User $user, Lesson $lesson): array
    {
        $gate = Gate::forUser($user);
        $hasVerbs = $lesson->items()->published()->where('kind', ItemKind::Verb->value)->exists();

        return array_map(function (LessonStep $step) use ($gate, $lesson, $hasVerbs) {
            if ($step === LessonStep::Verbs && ! $hasVerbs) {
                return ['step' => $step->value, 'access' => 'hidden']; // D-29
            }
            $check = $gate->inspect('useStep', [$lesson, $step]);
            if ($check->allowed()) {
                return ['step' => $step->value, 'access' => $lesson->isFree($step) ? 'free' : 'subscribed'];
            }

            return ['step' => $step->value, 'access' => 'locked',
                'reason' => $check->status() === 401 ? 'login_required' : 'subscription_required'];
        }, LessonStep::cases());
    }
}
