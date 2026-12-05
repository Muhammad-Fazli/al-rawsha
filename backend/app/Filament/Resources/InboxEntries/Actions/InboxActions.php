<?php

namespace App\Filament\Resources\InboxEntries\Actions;

use App\Exceptions\RuleViolation;
use App\Filament\Resources\InboxEntries\Schemas\InboxApprovalForm;
use App\Filament\Support\InboxPresenter;
use App\Models\InboxEntry;
use App\Services\Inbox\InboxService;
use Filament\Actions\Action;
use Filament\Forms\Components\FileUpload;
use Filament\Forms\Components\Textarea;
use Filament\Notifications\Notification;
use Filament\Support\Icons\Heroicon;
use Illuminate\Support\Facades\Storage;

/** Actions of the content inbox (D-48), through InboxService; its refusals become danger notifications. */
final class InboxActions
{
    /** Uploaded files wait here only while they are imported. */
    private const UPLOAD_DISK = 'local';

    private const UPLOAD_DIRECTORY = 'tmp/inbox';

    private const ZIP_TYPES = ['application/zip', 'application/x-zip-compressed', 'application/x-zip'];

    public static function import(): Action
    {
        return Action::make('importBotExport')
            ->label('بارگذاری خروجی ربات')
            ->icon(Heroicon::OutlinedArrowUpTray)
            ->visible(fn () => auth()->user()->can('import', InboxEntry::class))
            ->modalHeading('بارگذاری خروجی ربات')
            ->modalDescription('فایل ZIP خروجی ربات «الروشه ابزار» را بارگذاری کنید. موردهای تازه به صندوق اضافه می‌شوند و موردهای قبلی تکرار نمی‌شوند.')
            ->modalSubmitActionLabel('بارگذاری')
            ->schema([
                FileUpload::make('file')
                    ->label('فایل ZIP')
                    ->required()
                    ->acceptedFileTypes(self::ZIP_TYPES)
                    ->maxSize(config('admin.inbox.max_upload_kb'))
                    ->disk(self::UPLOAD_DISK)
                    ->directory(self::UPLOAD_DIRECTORY)
                    ->visibility('private')
                    ->storeFileNamesIn('file_name'),
            ])
            ->action(function (array $data, Action $action) {
                $disk = Storage::disk(self::UPLOAD_DISK);

                try {
                    $batch = app(InboxService::class)->importBotExport($disk->path($data['file']), $data['file_name'], auth()->user());
                    Notification::make()->title(InboxPresenter::importSummary($batch->counts))->success()->send();
                } catch (RuleViolation $e) {
                    Notification::make()->title($e->getMessage())->danger()->send();
                    $action->cancel();
                } finally {
                    $disk->delete($data['file']);
                }
            });
    }

    public static function approve(): Action
    {
        return Action::make('approve')
            ->label('تأیید و افزودن به درس (پیش‌نویس)')
            ->icon(Heroicon::OutlinedCheckCircle)
            ->color('success')
            ->authorize('review')
            ->modalHeading('تأیید و افزودن به درس')
            ->modalDescription('تأیید، مورد را به صورت پیش‌نویس به درس اضافه می‌کند؛ برای انتشار از صفحه‌ی درس یا کلمه اقدام کنید.')
            ->modalSubmitActionLabel('تأیید')
            ->fillForm(fn (InboxEntry $record) => app(InboxService::class)->approvalValues($record))
            ->schema(fn (InboxEntry $record) => InboxApprovalForm::fields($record))
            ->action(fn (InboxEntry $record, array $data, Action $action) => self::attempt($action, $record, function () use ($record, $data) {
                $result = app(InboxService::class)->approve($record, auth()->user(), $data);

                Notification::make()
                    ->title('مورد به صورت پیش‌نویس اضافه شد.')
                    ->success()
                    ->actions([Action::make('open')->label('مشاهده')->url(InboxPresenter::resultUrl($result))])
                    ->send();
            }));
    }

    public static function reject(): Action
    {
        return Action::make('reject')
            ->label('رد')
            ->icon(Heroicon::OutlinedXCircle)
            ->color('danger')
            ->authorize('review')
            ->requiresConfirmation()
            ->modalHeading('رد مورد')
            ->schema([Textarea::make('review_note')->label('توضیح')->rows(3)])
            ->action(fn (InboxEntry $record, array $data, Action $action) => self::attempt($action, $record, function () use ($record, $data) {
                app(InboxService::class)->reject($record, auth()->user(), $data['review_note']);

                Notification::make()->title('مورد رد شد.')->success()->send();
            }));
    }

    /** Runs a service call; a refusal closes the modal with a danger notification. The record is reloaded so the page shows its new state. */
    private static function attempt(Action $action, InboxEntry $record, callable $call): void
    {
        try {
            $call();
        } catch (RuleViolation $e) {
            Notification::make()->title($e->getMessage())->danger()->send();
            $action->cancel();
        } finally {
            $record->refresh();
        }
    }
}
