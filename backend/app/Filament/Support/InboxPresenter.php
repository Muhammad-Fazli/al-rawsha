<?php

namespace App\Filament\Support;

use App\Enums\InboxEntryKind;
use App\Filament\Resources\Books\BookResource;
use App\Filament\Resources\Items\ItemResource;
use App\Filament\Resources\Lessons\LessonResource;
use App\Models\BookChapter;
use App\Models\GrammarCategory;
use App\Models\InboxEntry;
use App\Models\Item;
use App\Models\LessonSection;
use App\Models\PhraseCategory;
use App\Services\Content\ContentPublisher;
use App\Support\GrammarHtml;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

/**
 * Turns an inbox entry into what the admin reads: its title and summary in the list, and a row per
 * field comparing the similar or target word on the site with what arrived.
 */
final class InboxPresenter
{
    public const NO_LESSON = 'بدون درس';

    /** The payload fields shown per kind; a merge shows the bot's additions. */
    private const FIELDS = [
        'item' => ['kind', 'arabic', 'phrase_category', 'meaning', 'examples', 'plural', 'verb_pattern'],
        'section' => ['type', 'title', 'grammar_cat', 'body'],
        'merge' => ['meaning', 'examples', 'plural', 'verb_pattern'],
        'chapter' => ['shelf', 'book', 'book_title', 'book_title_fa', 'title', 'title_fa', 'paragraphs'],
    ];

    private const FIELD_LABELS = [
        'kind' => 'نوع',
        'type' => 'نوع',
        'arabic' => 'عربی',
        'meaning' => 'معنی',
        'examples' => 'مثال‌ها',
        'plural' => 'جمع',
        'verb_pattern' => 'وزن فعل',
        'title' => 'عنوان',
        'grammar_cat' => 'دسته‌ی گرامر',
        'body' => 'متن',
        'phrase_category' => 'گروه عبارت',
        'shelf' => 'قفسه',
        'book' => 'کتاب (خالی: داستان تازه)',
        'book_title' => 'عنوان کتاب تازه',
        'book_title_fa' => 'عنوان فارسی کتاب تازه',
        'title_fa' => 'عنوان فارسی',
        'paragraphs' => 'متن (بندها)',
    ];

    private const COUNT_LABELS = [
        'added' => 'مورد اضافه شد',
        'already_in_inbox' => 'مورد از قبل در صندوق بود',
        'missing_words' => 'مورد برای کلمه‌ی حذف‌شده نادیده گرفته شد',
    ];

    private const SUMMARY_LENGTH = 60;

    /** For `with()`: everything the list and the view read. */
    public static function eagerLoad(): array
    {
        return ['batch', 'lesson.level', 'item.lesson.level', 'reviewer', 'result'];
    }

    /** The word's Arabic (a merge's is the target's), or a section's title. */
    public static function title(InboxEntry $entry): string
    {
        return match ($entry->kind) {
            InboxEntryKind::Item => $entry->payload['arabic'],
            InboxEntryKind::Merge => $entry->item?->arabic ?? '—',
            InboxEntryKind::Section, InboxEntryKind::Chapter => $entry->payload['title'],
        };
    }

    public static function titleIsArabic(InboxEntry $entry): bool
    {
        return $entry->kind !== InboxEntryKind::Section;
    }

    /** The meaning, or for a section its first line. */
    public static function summary(InboxEntry $entry): ?string
    {
        $payload = $entry->payload;
        $text = match ($entry->kind) {
            InboxEntryKind::Item => $payload['meaning'],
            InboxEntryKind::Merge => $payload['meaning_alternative'] ?? null,
            InboxEntryKind::Chapter => Arr::get($payload, 'paragraphs.0.fa'),
            InboxEntryKind::Section => match ($payload['type']) {
                'dialogue' => Arr::get($payload, 'body.lines.0.fa'),
                'passage' => Arr::get($payload, 'body.fa'),
                default => strip_tags((string) Arr::get($payload, 'body.html')),
            },
        };

        return filled($text) ? Str::limit($text, self::SUMMARY_LENGTH) : null;
    }

    /** The entry's lesson; a merge stays in its word's lesson. */
    public static function lesson(InboxEntry $entry): string
    {
        if ($entry->kind === InboxEntryKind::Chapter) {
            return '—';
        }

        $lesson = $entry->kind === InboxEntryKind::Merge ? $entry->item?->lesson : $entry->lesson;

        return $lesson ? ContentLabels::lesson($lesson) : self::NO_LESSON;
    }

    /** A new word or section without a lesson: the admin must pick one on approval. */
    public static function needsLesson(InboxEntry $entry): bool
    {
        return ! in_array($entry->kind, [InboxEntryKind::Merge, InboxEntryKind::Chapter], true) && $entry->lesson_id === null;
    }

    /** What the similar word column says, by kind. */
    public static function itemLabel(InboxEntry $entry): string
    {
        return $entry->kind === InboxEntryKind::Merge ? 'کلمه‌ی هدف' : 'کلمه‌ی مشابه در سایت';
    }

    /**
     * Column titles of the comparison: the word on the site (when there is one) and what arrived.
     *
     * @return array<string, string>
     */
    public static function columns(InboxEntry $entry): array
    {
        return [
            ...($entry->item ? ['now' => self::itemLabel($entry)] : []),
            'proposed' => 'رسیده از ربات',
        ];
    }

    /**
     * @return list<array{label: string, now: list<array>, proposed: list<array>}>
     */
    public static function comparison(InboxEntry $entry): array
    {
        $incoming = self::incoming($entry);
        // The word as an approval would build on it: live values with its pending draft laid over.
        $current = $entry->item ? app(ContentPublisher::class)->formData($entry->item) : [];

        return collect(self::FIELDS[$entry->kind->value])
            ->map(fn (string $field) => [
                'label' => self::FIELD_LABELS[$field],
                'now' => self::lines($field, $current[$field] ?? null),
                'proposed' => self::lines($field, $incoming[$field] ?? null),
            ])
            ->reject(fn (array $row) => $row['now'] === [] && $row['proposed'] === [])
            ->values()
            ->all();
    }

    public static function resultLabel(?Model $result): ?string
    {
        return match (true) {
            $result instanceof Item => $result->arabic,
            $result instanceof LessonSection, $result instanceof BookChapter => $result->title,
            default => null,
        };
    }

    /** The edit page of what an approval created: the word, or the lesson a section went into. */
    public static function resultUrl(?Model $result): ?string
    {
        return match (true) {
            $result instanceof Item => ItemResource::getUrl('edit', ['record' => $result]),
            $result instanceof LessonSection => LessonResource::getUrl('edit', ['record' => $result->lesson_id]),
            $result instanceof BookChapter => BookResource::getUrl('edit', ['record' => $result->book_id]),
            default => null,
        };
    }

    /** "3 مورد اضافه شد، 1 مورد از قبل در صندوق بود"; zero counts are left out. */
    public static function importSummary(array $counts): string
    {
        return collect(self::COUNT_LABELS)
            ->map(fn (string $label, string $key) => ($counts[$key] ?? 0) ? "{$counts[$key]} {$label}" : null)
            ->filter()
            ->join('، ') ?: 'موردی برای افزودن در فایل نبود.';
    }

    /** The payload as the fields of the target; a merge's meaning is the bot's alternative one. */
    private static function incoming(InboxEntry $entry): array
    {
        $payload = $entry->payload;

        return $entry->kind === InboxEntryKind::Merge ? [...$payload, 'meaning' => $payload['meaning_alternative'] ?? null] : $payload;
    }

    /** @return list<array{text: string, arabic: bool}> */
    private static function lines(string $field, mixed $value): array
    {
        return match (true) {
            blank($value) => [],
            $field === 'kind' => ProposalPresenter::lines($field, ContentLabels::itemKinds()[$value] ?? $value),
            $field === 'phrase_category' => ProposalPresenter::lines($field, PhraseCategory::where('slug', $value)->value('title') ?? $value),
            $field === 'grammar_cat' => ProposalPresenter::lines($field, GrammarCategory::where('number', $value)->value('title') ?? $value),
            $field === 'paragraphs' => collect($value)->flatMap(fn (array $p) => [['text' => $p['ar'], 'arabic' => true], ['text' => $p['fa'], 'arabic' => false]])->all(),
            $field === 'type' => ProposalPresenter::lines($field, ContentLabels::sectionTypes()[$value] ?? $value),
            // The payload is not cleaned by the model yet, so grammar HTML is cleaned for display.
            $field === 'body' && isset($value['html']) => [['text' => '', 'arabic' => false, 'html' => GrammarHtml::clean((string) $value['html'])]],
            default => ProposalPresenter::lines($field, $value),
        };
    }
}
