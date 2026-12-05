<?php

namespace App\Filament\Actions;

use App\Exceptions\ContentRuleViolation;
use App\Filament\Resources\Items\Schemas\ItemForm;
use App\Filament\Resources\Lessons\Schemas\SectionForm;
use App\Filament\Support\ContentLabels;
use App\Filament\Support\StudyContent;
use App\Models\ContentProposal;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Services\Content\ProposalService;
use Filament\Actions\Action;
use Filament\Forms\Components\Hidden;
use Filament\Forms\Components\Repeater;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Notifications\Notification;
use Filament\Support\Enums\Size;
use Filament\Support\Icons\Heroicon;

/**
 * Actions of the native-review workflow (D-45): natives propose corrections from the study page,
 * admins approve or reject them. Everything goes through ProposalService; its refusals become
 * notifications instead of errors.
 */
final class ProposalActions
{
    /** Arguments carry the id of the row: `['item' => 5]`. */
    public static function proposeWord(): Action
    {
        return self::propose('proposeWord', [
            Select::make('lesson_id')->label('درس')->options(fn () => StudyContent::lessonOptions())->searchable()->required(),
            ...ItemForm::textFields(),
        ])
            ->fillForm(fn (array $arguments) => self::proposals()->currentValues(Item::findOrFail($arguments['item'])))
            ->action(fn (array $data, array $arguments, Action $action) => self::attempt(
                $action,
                fn () => self::proposals()->proposeEdit(Item::findOrFail($arguments['item']), $data, $data['note'], auth()->user()),
                retry: true,
            ));
    }

    /** Arguments: `['section' => 5]`; for a dialogue. */
    public static function proposeDialogue(): Action
    {
        return self::proposeSection('proposeDialogue', [
            SectionForm::dialogueLines(),
        ], fn (array $body) => ['lines' => collect($body['lines'])->map(fn (array $line) => [
            'ar' => $line['ar'],
            'fa' => $line['fa'],
        ])->values()->all()]);
    }

    /** Arguments: `['section' => 5]`; for a passage. */
    public static function proposePassage(): Action
    {
        return self::proposeSection('proposePassage', SectionForm::passageFields(), fn (array $body) => [
            'ar' => $body['ar'],
            'fa' => $body['fa'],
        ]);
    }

    /** Arguments: `['lesson' => 5]`. The list holds the lesson's words as the study page shows them. */
    public static function proposeOrder(): Action
    {
        return self::propose('proposeOrder', [
            Repeater::make('items')
                ->label('ترتیب کلمات')
                ->schema([
                    Hidden::make('id'),
                    TextInput::make('arabic')->hiddenLabel()->disabled()->dehydrated(false)->extraInputAttributes(ContentLabels::ARABIC_INPUT_ATTRIBUTES),
                ])
                ->addable(false)
                ->deletable(false)
                ->reorderable()
                ->compact(),
        ])
            ->label('پیشنهاد ترتیب کلمات')
            ->fillForm(fn (array $arguments) => [
                'items' => StudyContent::lesson($arguments['lesson'])->items->map->only(['id', 'arabic'])->values()->all(),
            ])
            ->action(function (array $data, array $arguments, Action $action) {
                $lesson = StudyContent::lesson($arguments['lesson']);
                $submitted = collect($data['items'])->pluck('id')->map(fn ($id) => (int) $id)->values()->all();

                self::attempt(
                    $action,
                    fn () => self::proposals()->proposeOrder($lesson, self::inFullOrder($lesson, $submitted), $data['note'], auth()->user()),
                    retry: true,
                );
            });
    }

    public static function approve(): Action
    {
        return self::review('approve', 'تأیید', Heroicon::OutlinedCheckCircle, 'success')
            ->modalDescription('اصلاح متن در پیش‌نویس همان مورد ذخیره می‌شود و باید جداگانه منتشر شود؛ ترتیب کلمات بلافاصله اعمال می‌شود.')
            ->action(fn (ContentProposal $record, array $data, Action $action) => self::attempt(
                $action,
                fn () => self::proposals()->approve($record, auth()->user(), $data['review_note']),
                'پیشنهاد تأیید شد.',
            ));
    }

    public static function reject(): Action
    {
        return self::review('reject', 'رد', Heroicon::OutlinedXCircle, 'danger', noteRequired: true)
            ->action(fn (ContentProposal $record, array $data, Action $action) => self::attempt(
                $action,
                fn () => self::proposals()->reject($record, auth()->user(), $data['review_note']),
                'پیشنهاد رد شد.',
            ));
    }

    /** A native's modal: the given fields and an optional note, behind the `create` policy. */
    private static function propose(string $name, array $fields): Action
    {
        return Action::make($name)
            ->label('پیشنهاد اصلاح')
            ->icon(Heroicon::OutlinedPencilSquare)
            ->color('gray')
            ->size(Size::Small)
            ->authorize('create', ContentProposal::class)
            ->modalHeading('پیشنهاد اصلاح')
            ->modalSubmitActionLabel('ثبت پیشنهاد')
            ->schema([...$fields, Textarea::make('note')->label('توضیح')->rows(3)]);
    }

    /** @param  callable(array): array  $shapeBody  keeps the body in exactly the shape the section stores */
    private static function proposeSection(string $name, array $fields, callable $shapeBody): Action
    {
        return self::propose($name, $fields)
            ->fillForm(fn (array $arguments) => self::proposals()->currentValues(LessonSection::findOrFail($arguments['section'])))
            ->action(fn (array $data, array $arguments, Action $action) => self::attempt(
                $action,
                fn () => self::proposals()->proposeEdit(
                    LessonSection::findOrFail($arguments['section']),
                    ['body' => $shapeBody($data['body'])],
                    $data['note'],
                    auth()->user(),
                ),
                retry: true,
            ));
    }

    private static function review(string $name, string $label, Heroicon $icon, string $color, bool $noteRequired = false): Action
    {
        return Action::make($name)
            ->label($label)
            ->icon($icon)
            ->color($color)
            ->authorize('review')
            ->modalHeading($label)
            ->schema([Textarea::make('review_note')->label('توضیح')->rows(3)->required($noteRequired)]);
    }

    /**
     * Runs a service call and reports the outcome. A refused proposal keeps its modal open so the
     * native can fix it; a refused review (already decided) closes it.
     */
    private static function attempt(Action $action, callable $call, string $success = 'پیشنهاد ثبت شد و پس از بررسی مدیر اعمال می‌شود.', bool $retry = false): void
    {
        try {
            $call();
        } catch (ContentRuleViolation $e) {
            Notification::make()->title($e->getMessage())->danger()->send();
            $retry ? $action->halt() : $action->cancel();
        }

        Notification::make()->title($success)->success()->send();
    }

    /**
     * The submitted order covers the words the native sees; hidden words keep their slots so the
     * proposal compares with the lesson's real order.
     *
     * @param  list<int>  $submitted
     * @return list<int>
     */
    private static function inFullOrder(Lesson $lesson, array $submitted): array
    {
        $shown = $lesson->items->modelKeys();
        $order = self::proposals()->wordOrder($lesson);

        foreach ($order as $slot => $id) {
            if (in_array($id, $shown, true)) {
                $order[$slot] = array_shift($submitted);
            }
        }

        return $order;
    }

    private static function proposals(): ProposalService
    {
        return app(ProposalService::class);
    }
}
