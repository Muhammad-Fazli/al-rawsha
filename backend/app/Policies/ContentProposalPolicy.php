<?php

namespace App\Policies;

use App\Enums\PanelRole;
use App\Models\ContentProposal;
use App\Models\User;

/** D-45: natives propose and see their own proposals; admins see all and review them. */
class ContentProposalPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->panel_role !== null;
    }

    public function view(User $user, ContentProposal $proposal): bool
    {
        return $user->isPanelAdmin() || $proposal->user_id === $user->id;
    }

    /** See every native's proposals (list scope and pending badge); others see only their own. */
    public function viewAll(User $user): bool
    {
        return $user->isPanelAdmin();
    }

    public function create(User $user): bool
    {
        return $user->panel_role === PanelRole::Native;
    }

    /** Approve or reject. */
    public function review(User $user, ContentProposal $proposal): bool
    {
        return $user->isPanelAdmin() && $proposal->isPending();
    }

    public function update(User $user, ContentProposal $proposal): bool
    {
        return false;
    }

    public function delete(User $user, ContentProposal $proposal): bool
    {
        return false;
    }

    public function deleteAny(User $user): bool
    {
        return false;
    }
}
