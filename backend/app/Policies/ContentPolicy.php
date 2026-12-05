<?php

namespace App\Policies;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;

/**
 * Admin-panel rules for course content (D-42, D-44): every panel role may read; only admins change
 * or publish. Nothing is ever deleted (it is hidden instead), so delete is refused for everyone.
 */
abstract class ContentPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->panel_role !== null;
    }

    public function view(User $user, Model $record): bool
    {
        return $user->panel_role !== null;
    }

    public function create(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function update(User $user, Model $record): bool
    {
        return $user->isPanelAdmin();
    }

    /** Publish, discard a draft, hide, restore. */
    public function publish(User $user, Model $record): bool
    {
        return $user->isPanelAdmin();
    }

    public function reorder(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function delete(User $user, Model $record): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }
}
