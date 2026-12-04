<?php

namespace App\Enums;

/** The steps of a lesson (D-25), in display order. */
enum LessonStep: string
{
    case Words = 'words';
    case Lesson = 'lesson';
    case Flashcards = 'flashcards';
    case Reverse = 'reverse';
    case Verbs = 'verbs';
    case Dictation = 'dictation';
    case Quiz = 'quiz';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    /** Default free steps for a newly imported lesson (D-24): lesson 1 of a level is fully free. */
    public static function defaultFree(int $lessonNumber): array
    {
        return $lessonNumber === 1 ? self::values() : [self::Words->value];
    }
}
