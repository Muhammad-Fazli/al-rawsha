<?php

namespace App\Filament\Actions;

use App\Enums\ContentStatus;
use App\Models\Lesson;
use App\Services\Content\ContentPublisher;
use Filament\Actions\Action;
use Filament\Notifications\Notification;
use Filament\Resources\Pages\EditRecord;
use Filament\Support\Icons\Heroicon;
use Illuminate\Database\Eloquent\Model;
use Livewire\Component;

/**
 * Publishing actions for any publishable row (D-43, D-44). Usable on record pages and in table rows.
 * Each one checks the content policy, so natives never see them.
 */
final class ContentActions
{
    /** @return list<Action> */
    public static function all(): array
    {
        return [self::publish(), self::discardDraft(), self::hide(), self::restore()];
    }

    public static function publish(): Action
    {
        return Action::make('publish')
            ->label('انتشار')
            ->icon(Heroicon::OutlinedCheckCircle)
            ->color('success')
            ->requiresConfirmation()
            ->modalDescription('تغییرات این مورد برای همه‌ی کاربران دیده می‌شود.')
            ->visible(fn (Model $record) => self::can('publish', $record) && ($record->status === ContentStatus::Draft
                || ($record->isPublished() && $record->draft !== null)))
            ->action(function (Model $record, Component $livewire) {
                app(ContentPublisher::class)->publish($record, auth()->user());
                self::done('منتشر شد.', $record, $livewire);
            });
    }

    public static function discardDraft(): Action
    {
        return Action::make('discardDraft')
            ->label('دور ریختن پیش‌نویس')
            ->icon(Heroicon::OutlinedArrowUturnLeft)
            ->color('gray')
            ->requiresConfirmation()
            ->modalDescription('تغییرات منتشرنشده پاک می‌شود و نسخه‌ی فعلی می‌ماند.')
            ->visible(fn (Model $record) => self::can('publish', $record) && $record->isPublished() && $record->draft !== null)
            ->action(function (Model $record, Component $livewire) {
                app(ContentPublisher::class)->discardDraft($record, auth()->user());
                self::done('پیش‌نویس دور ریخته شد.', $record, $livewire);
            });
    }

    public static function hide(): Action
    {
        return Action::make('hide')
            ->label('پنهان کردن')
            ->icon(Heroicon::OutlinedEyeSlash)
            ->color('danger')
            ->requiresConfirmation()
            ->modalDescription('از اپ پنهان می‌شود؛ پیشرفت و لایتنر کاربران روی آن حفظ می‌شود و قابل برگشت است.')
            ->visible(fn (Model $record) => self::can('publish', $record) && $record->isPublished())
            ->action(function (Model $record, Component $livewire) {
                app(ContentPublisher::class)->hide($record, auth()->user());
                self::done('پنهان شد.', $record, $livewire);
            });
    }

    public static function restore(): Action
    {
        return Action::make('restoreHidden')
            ->label('برگرداندن')
            ->icon(Heroicon::OutlinedEye)
            ->color('success')
            ->requiresConfirmation()
            ->visible(fn (Model $record) => self::can('publish', $record) && $record->status === ContentStatus::Hidden)
            ->action(function (Model $record, Component $livewire) {
                app(ContentPublisher::class)->restore($record, auth()->user());
                self::done('به اپ برگشت.', $record, $livewire);
            });
    }

    /** "Publish every change in this lesson": the lesson, its sections and its words. */
    public static function publishLesson(): Action
    {
        return Action::make('publishLesson')
            ->label('انتشار همه‌ی تغییرات این درس')
            ->icon(Heroicon::OutlinedRocketLaunch)
            ->color('success')
            ->requiresConfirmation()
            ->modalDescription('درس، بخش‌ها و کلمه‌های پیش‌نویس یا دارای تغییر منتشر می‌شوند. موارد پنهان پنهان می‌مانند.')
            ->visible(fn (Lesson $record) => self::can('publish', $record))
            ->action(function (Lesson $record, Component $livewire) {
                $count = app(ContentPublisher::class)->publishLesson($record, auth()->user());
                self::done($count ? "{$count} مورد منتشر شد." : 'تغییر منتشرنشده‌ای نبود.', $record, $livewire);
            });
    }

    private static function can(string $ability, Model $record): bool
    {
        return (bool) auth()->user()?->can($ability, $record);
    }

    /** Confirms the change and, on an edit page, reloads the form so it shows the new live values. */
    private static function done(string $message, Model $record, Component $livewire): void
    {
        if ($livewire instanceof EditRecord) {
            $record->refresh();
            $livewire->refreshFormData($record->editableAttributes());
        }

        Notification::make()->title($message)->success()->send();
    }
}
