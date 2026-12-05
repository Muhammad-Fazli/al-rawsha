<?php

namespace App\Policies;

use App\Models\Plan;
use App\Models\User;

/** Plans are managed by admins only (D-46). Plans are deactivated, never deleted (subscriptions point to them). */
class PlanPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function view(User $user, Plan $plan): bool
    {
        return $user->isPanelAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function update(User $user, Plan $plan): bool
    {
        return $user->isPanelAdmin();
    }

    public function delete(User $user, Plan $plan): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }
}
