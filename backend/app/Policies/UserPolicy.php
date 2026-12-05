<?php

namespace App\Policies;

use App\Models\User;

/**
 * Learner accounts in the admin panel (D-46): admins see profiles and progress, export the list and
 * grant or revoke subscriptions, and see the analytics (D-47). Accounts are not edited, blocked or
 * deleted from the panel.
 */
class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function view(User $user, User $learner): bool
    {
        return $user->isPanelAdmin();
    }

    public function export(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function manageSubscription(User $user, User $learner): bool
    {
        return $user->isPanelAdmin();
    }

    /** The learner analytics dashboard (D-47). */
    public function viewAnalytics(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function create(User $user): bool
    {
        return false;
    }

    public function update(User $user, User $learner): bool
    {
        return false;
    }

    public function delete(User $user, User $learner): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }
}
