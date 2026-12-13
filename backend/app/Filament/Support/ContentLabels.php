<?php

namespace App\Filament\Support;

use App\Enums\ItemKind;
use App\Enums\LessonStep;
use App\Enums\SectionType;
use App\Models\Item;
use App\Models\Lesson;
use Filament\Support\Contracts\HasLabel;

/** Persian labels and shared HTML attributes for course content in the panel. */
final class ContentLabels
{
    /** Marks Arabic text so the panel CSS gives it the Tajrid font. */
    public const ARABIC_ATTRIBUTES = ['lang' => 'ar'];

    public const ARABIC_INPUT_ATTRIBUTES = ['lang' => 'ar', 'dir' => 'rtl'];

    /** Navigation group of the native reviewers' pages. */
    public const REVIEW_GROUP = 'بازبینی';

    /** @return array<string, string> value => Persian label */
    public static function itemKinds(): array
    {
        return self::options(ItemKind::cases());
    }

    /** @return array<string, string> */
    public static function sectionTypes(): array
    {
        return self::options(SectionType::cases());
    }

    /** @return array<string, string> */
    public static function lessonSteps(): array
    {
        return self::options(LessonStep::cases());
    }

    /**
     * @param  list<HasLabel&\BackedEnum>  $cases
     * @return array<string, string>
     */
    private static function options(array $cases): array
    {
        return array_column(array_map(fn ($c) => [$c->value, $c->getLabel()], $cases), 1, 0);
    }

    /** "1-2 — سلام"; the lesson's level must be loaded. */
    public static function lesson(Lesson $lesson): string
    {
        return $lesson->key().' — '.$lesson->title;
    }

    /** A word's place: its lesson, or its level when it has none (D-52); needs `lesson.level` and `level` loaded. */
    public static function itemPlace(Item $item): string
    {
        return $item->lesson ? self::lesson($item->lesson) : "سطح {$item->level?->number} — بدون درس";
    }
}
