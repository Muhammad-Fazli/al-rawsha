<?php

namespace App\Enums;

/** Where a quiz result came from (`quiz_results.source`). */
enum QuizSource: string
{
    case App = 'app';
    case Import = 'import';
}
