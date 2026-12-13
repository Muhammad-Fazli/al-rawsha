<?php

namespace App\Services;

use App\Models\Item;
use App\Models\SavedItem;
use App\Models\User;

/** «کلمات من» (API.md §3.4). Both verbs are idempotent, so the offline queue can resend them. */
class SavedItemService
{
    public function save(User $user, Item $item): void
    {
        SavedItem::insertOrIgnore(['user_id' => $user->id, 'item_id' => $item->id, 'created_at' => now()]);
    }

    public function remove(User $user, Item $item): void
    {
        SavedItem::where(['user_id' => $user->id, 'item_id' => $item->id])->delete();
    }
}
