<?php

namespace App\Services;

use App\Enums\SubscriptionSource;
use App\Exceptions\RuleViolation;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Admin-granted subscriptions (D-18, D-46). No payment yet, so `source` is always "admin".
 * A new grant starts when the user's current access ends, so remaining days are never lost.
 * Revoking ends access now; rows are kept as the record of what was granted and taken back.
 */
class SubscriptionService
{
    public function grant(User $user, Plan $plan, User $admin, ?string $note = null): Subscription
    {
        if (! $plan->is_active) {
            throw new RuleViolation('این پلن غیرفعال است و قابل اعطا نیست.');
        }

        return DB::transaction(function () use ($user, $plan, $admin, $note) {
            User::lockFor($user); // one grant at a time per user

            $start = $this->accessEndsAt($user) ?? now();
            $subscription = new Subscription;
            $subscription->user()->associate($user);
            $subscription->plan()->associate($plan);
            $subscription->starts_at = $start;
            $subscription->ends_at = $start->copy()->addDays($plan->duration_days);
            $subscription->source = SubscriptionSource::Admin->value;
            $subscription->granted_by = $admin->id;
            $subscription->note = filled($note) ? trim($note) : null;
            $subscription->save();
            $user->forgetActiveSubscription();

            return $subscription;
        });
    }

    /** Ends the current period and cancels queued extensions. Returns how many rows changed. */
    public function revoke(User $user, User $admin, ?string $note = null): int
    {
        return DB::transaction(function () use ($user, $admin, $note) {
            $now = now();
            $rows = $user->subscriptions()->notEnded()->lockForUpdate()->get();
            if ($rows->isEmpty()) {
                throw new RuleViolation('این کاربر اشتراک فعالی ندارد.');
            }

            foreach ($rows as $row) {
                // A queued extension that never started ends at its own start: zero length.
                $row->ends_at = $row->starts_at->isFuture() ? $row->starts_at : $now;
                $row->revoked_at = $now;
                $row->revoked_by = $admin->id;
                if (filled($note)) {
                    $row->note = trim(($row->note ? $row->note.' — ' : '').$note);
                }
                $row->save();
            }
            $user->forgetActiveSubscription();

            return $rows->count();
        });
    }

    /** End of the user's access including queued extensions, or null when none is running. */
    private function accessEndsAt(User $user): ?Carbon
    {
        $end = $user->subscriptions()->notEnded()->max('ends_at');

        return $end ? Carbon::parse($end) : null;
    }
}
