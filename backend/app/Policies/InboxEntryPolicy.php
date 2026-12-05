<?php

namespace App\Policies;

use App\Models\InboxEntry;
use App\Models\User;

/**
 * The content inbox (D-48) is for admins only: they upload files, approve and reject. Entries
 * come only from imports and are never edited directly or deleted.
 */
class InboxEntryPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function view(User $user, InboxEntry $entry): bool
    {
        return $user->isPanelAdmin();
    }

    public function import(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function review(User $user, InboxEntry $entry): bool
    {
        return $user->isPanelAdmin() && $entry->isPending();
    }

    public function create(User $user): bool
    {
        return false;
    }

    public function update(User $user, InboxEntry $entry): bool
    {
        return false;
    }

    public function delete(User $user, InboxEntry $entry): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }
}
