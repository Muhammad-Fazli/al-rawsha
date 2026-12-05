<?php

namespace App\Filament\Resources\Users\Actions;

use App\Exceptions\RuleViolation;
use App\Filament\Resources\Users\RelationManagers\SubscriptionsRelationManager;
use App\Filament\Support\SubscriptionLabels;
use App\Models\Plan;
use App\Models\User;
use App\Services\SubscriptionService;
use Filament\Actions\Action;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Support\Icons\Heroicon;
use Livewire\Component;

/** Header actions of the learner page: grant and revoke, through SubscriptionService (D-46). */
final class SubscriptionActions
{
    public static function grant(): Action
    {
        return Action::make('grantSubscription')
            ->label('اعطای اشتراک')
            ->icon(Heroicon::OutlinedGift)
            ->authorize('manageSubscription')
            ->modalHeading('اعطای اشتراک')
            ->modalDescription('اشتراک جدید پس از پایان دسترسی فعلی کاربر شروع می‌شود و روزهای باقی‌مانده از بین نمی‌رود.')
            ->modalSubmitActionLabel('اعطا')
            ->schema([
                Select::make('plan_id')
                    ->label('پلن')
                    ->options(fn () => Plan::active()->orderBy('duration_days')->get()->mapWithKeys(fn (Plan $plan) => [$plan->id => SubscriptionLabels::plan($plan)]))
                    ->required(),
                self::note(),
            ])
            ->action(fn (User $record, array $data, Action $action, Component $livewire) => self::attempt(
                $action,
                $livewire,
                fn () => app(SubscriptionService::class)->grant($record, Plan::findOrFail($data['plan_id']), auth()->user(), $data['note']),
                'اشتراک اعطا شد.',
            ));
    }

    public static function revoke(): Action
    {
        return Action::make('revokeSubscription')
            ->label('لغو اشتراک')
            ->icon(Heroicon::OutlinedNoSymbol)
            ->color('danger')
            ->authorize('manageSubscription')
            ->visible(fn (User $record) => $record->hasActiveSubscription())
            ->requiresConfirmation()
            ->modalHeading('لغو اشتراک')
            ->modalDescription('دسترسی کاربر همین حالا پایان می‌یابد و اشتراک‌های در صف لغو می‌شوند.')
            ->schema([self::note()])
            ->action(fn (User $record, array $data, Action $action, Component $livewire) => self::attempt(
                $action,
                $livewire,
                fn () => app(SubscriptionService::class)->revoke($record, auth()->user(), $data['note']),
                'اشتراک لغو شد.',
            ));
    }

    private static function note(): Textarea
    {
        return Textarea::make('note')->label('توضیح')->rows(3);
    }

    /** Runs the service call; a refusal closes the modal with a danger notification, success reloads the page data. */
    private static function attempt(Action $action, Component $livewire, callable $call, string $success): void
    {
        try {
            $call();
            Notification::make()->title($success)->success()->send();
            $livewire->dispatch(SubscriptionsRelationManager::CHANGED_EVENT);
        } catch (RuleViolation $e) {
            Notification::make()->title($e->getMessage())->danger()->send();
            $action->cancel();
        }
    }
}
