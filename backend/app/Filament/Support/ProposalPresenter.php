<?php

namespace App\Filament\Support;

use App\Enums\ProposalKind;
use App\Models\ContentProposal;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use App\Services\Content\ProposalService;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Support\Arr;

/**
 * Turns a proposal into what reviewers read: its target, and for each proposed field the value when
 * proposed, the value now and the proposal, as lines of text.
 *
 * @phpstan-type Line array{text: string, arabic: bool}
 */
final class ProposalPresenter
{
    private const FIELD_LABELS = [
        'arabic' => 'عربی',
        'meaning' => 'معنی',
        'examples' => 'مثال‌ها',
        'plural' => 'جمع',
        'lesson_id' => 'درس',
        'body' => 'متن',
        'items' => 'ترتیب کلمات',
    ];

    /** Single-value fields whose text is Arabic. */
    private const ARABIC_FIELDS = ['arabic', 'plural', 'verb_pattern'];

    private const MISSING_TARGET = 'حذف‌شده';

    /** For `with()`: loads the targets target() reads, a lesson's level included. */
    public static function eagerLoadTarget(): array
    {
        return [
            'proposable' => fn (MorphTo $target) => $target->morphWith([Lesson::class => ['level']]),
        ];
    }

    public static function target(ContentProposal $proposal): string
    {
        return match (true) {
            $proposal->proposable instanceof Item => $proposal->proposable->arabic,
            $proposal->proposable instanceof LessonSection => $proposal->proposable->title,
            $proposal->proposable instanceof Lesson => ContentLabels::lesson($proposal->proposable),
            default => self::MISSING_TARGET,
        };
    }

    public static function targetIsArabic(ContentProposal $proposal): bool
    {
        return $proposal->proposable instanceof Item;
    }

    /**
     * @return list<array{label: string, before: list<array{text: string, arabic: bool}>, now: list<array{text: string, arabic: bool}>, proposed: list<array{text: string, arabic: bool}>}>
     */
    public static function comparison(ContentProposal $proposal, ProposalService $service): array
    {
        $record = $proposal->proposable;
        $now = match (true) {
            ! $record => [],
            $proposal->kind === ProposalKind::Reorder => ['items' => $service->wordOrder($record)],
            default => $service->currentValues($record),
        };

        return collect($proposal->proposed)
            ->map(fn ($proposed, string $field) => [
                'label' => self::FIELD_LABELS[$field] ?? $field,
                'before' => self::lines($field, $proposal->original[$field] ?? null),
                'now' => self::lines($field, $now[$field] ?? null),
                'proposed' => self::lines($field, $proposed),
            ])
            ->values()
            ->all();
    }

    /** @return list<array{text: string, arabic: bool}> */
    public static function lines(string $field, mixed $value): array
    {
        if (blank($value)) {
            return [];
        }

        return match ($field) {
            'lesson_id' => [self::line(self::lessonLabel((int) $value))],
            'items' => self::words($value),
            'body' => self::bodyLines($value),
            'examples' => array_map(fn (string $example) => self::line($example, true), $value),
            default => [self::line((string) $value, in_array($field, self::ARABIC_FIELDS, true))],
        };
    }

    /** A dialogue's lines or a passage: Arabic first, then its Persian. */
    private static function bodyLines(array $body): array
    {
        $pairs = $body['lines'] ?? [$body];

        return collect($pairs)
            ->flatMap(fn (array $pair) => [self::line((string) Arr::get($pair, 'ar'), true), self::line((string) Arr::get($pair, 'fa'))])
            ->all();
    }

    private static function lessonLabel(int $id): string
    {
        $lesson = Lesson::with('level')->find($id);

        return $lesson ? ContentLabels::lesson($lesson) : "#{$id}";
    }

    /** @param  list<int>  $ids */
    private static function words(array $ids): array
    {
        $words = Item::whereIn('id', $ids)->pluck('arabic', 'id');

        return array_map(fn (int $id) => self::line($words[$id] ?? "#{$id}", true), $ids);
    }

    private static function line(string $text, bool $arabic = false): array
    {
        return ['text' => $text, 'arabic' => $arabic];
    }
}
