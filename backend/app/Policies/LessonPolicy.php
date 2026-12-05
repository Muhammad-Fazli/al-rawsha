<?php

namespace App\Policies;

use App\Enums\LessonStep;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Auth\Access\Response;

/**
 * The single content-access rule for learners (API.md §2, D-24; guests are allowed through `?User`),
 * plus the admin-panel rules every content type shares (ContentPolicy).
 */
class LessonPolicy extends ContentPolicy
{
    public function useStep(?User $user, Lesson $lesson, LessonStep $step): Response
    {
        if ($lesson->isFree($step)) {
            return Response::allow();
        }
        if (! $user) {
            return Response::denyWithStatus(401, 'برای این بخش اول وارد حسابت شو.', 'unauthenticated');
        }
        if ($user->hasActiveSubscription()) {
            return Response::allow();
        }

        return Response::denyWithStatus(403, 'برای این بخش اشتراک لازم است.', 'subscription_required');
    }
}
