<?php

namespace App\Services;

use App\Models\Item;
use App\Models\RecentItem;
use App\Models\User;

/** «اخیراً دیده شده» (API.md §3.4a): the last words a learner opened, capped at config('learning.recent_max'). */
class RecentItemService
{
    /** Move the item to the front of the learner's list and drop whatever falls past the cap. */
    public function touch(User $user, Item $item): void
    {
        RecentItem::query()->toBase()->upsert(
            [['user_id' => $user->id, 'item_id' => $item->id, 'viewed_at' => now()]],
            ['user_id', 'item_id'],
            ['viewed_at'],
        );

        $keep = RecentItem::where('user_id', $user->id)->orderByDesc('viewed_at')->orderByDesc('item_id')
            ->limit((int) config('learning.recent_max', 20))->pluck('item_id');
        RecentItem::where('user_id', $user->id)->whereNotIn('item_id', $keep)->delete();
    }
}
