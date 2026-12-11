<?php

namespace App\Filament\Support;

use App\Enums\LessonStep;
use App\Models\Item;
use App\Models\Lesson;
use App\Models\LessonSection;
use Illuminate\Support\Arr;

/** Persian labels and shared HTML attributes for course content in the panel. */
final class ContentLabels
{
    /** Marks Arabic text so the panel CSS gives it the Tajrid font. */
    public const ARABIC_ATTRIBUTES = ['lang' => 'ar'];

    public const ARABIC_INPUT_ATTRIBUTES = ['lang' => 'ar', 'dir' => 'rtl'];

    /** Navigation group of the native reviewers' pages. */
    public const REVIEW_GROUP = 'بازبینی';

    private const ITEM_KINDS = [
        'word' => 'کلمه',
        'idiom' => 'اصطلاح',
        'sentence' => 'جمله',
        'verb' => 'فعل',
    ];

    private const LESSON_STEPS = [
        'words' => 'کلمه‌ها',
        'lesson' => 'درس',
        'flashcards' => 'فلش‌کارت',
        'reverse' => 'معکوس',
        'verbs' => 'فعل‌ها',
        'dictation' => 'املا',
        'quiz' => 'آزمون',
    ];

    private const SECTION_TYPES = [
        'dialogue' => 'گفتگو',
        'grammar' => 'نکته‌ی گرامری',
        'passage' => 'متن',
    ];

    /** @return array<string, string> */
    public static function itemKinds(): array
    {
        return Arr::only(self::ITEM_KINDS, Item::KINDS);
    }

    /** @return array<string, string> */
    public static function sectionTypes(): array
    {
        return Arr::only(self::SECTION_TYPES, LessonSection::TYPES);
    }

    /** @return array<string, string> */
    public static function lessonSteps(): array
    {
        return Arr::only(self::LESSON_STEPS, LessonStep::values());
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
