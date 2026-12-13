<?php

namespace App\Http\Requests\Me;

use App\Models\Item;
use Illuminate\Foundation\Http\FormRequest;

/**
 * POST /me/import (D-11). Only the overall shape is validated here; individual entries that don't
 * match the course (unknown item or lesson, bad date) are skipped and counted by LocalImportService.
 */
class ImportLocalRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'import_id' => ['required', 'uuid'],
            'saved' => ['sometimes', 'array', 'max:5000'],
            'saved.*' => ['string', 'max:'.Item::PUBLIC_ID_MAX_LENGTH],
            'cards' => ['sometimes', 'array', 'max:5000'],
            'cards.*.b' => ['integer', 'between:0,5'],
            'cards.*.d' => ['numeric'],
            'cards.*.r' => ['integer', 'min:0'],
            'progress' => ['sometimes', 'array:last,done,visited'],
            'progress.last' => ['nullable', 'array'],
            'progress.done' => ['sometimes', 'array', 'max:500'],
            'progress.done.*' => ['string', 'max:5'],
            'progress.visited' => ['sometimes', 'array', 'max:500'],
            'progress.visited.*' => ['string', 'max:5'],
            'quiz' => ['sometimes', 'array:best'],
            'quiz.best' => ['sometimes', 'array', 'max:500'],
            'quiz.best.*' => ['integer', 'between:0,100'],
            'activity' => ['sometimes', 'array', 'max:5000'],
            'activity.*' => ['integer', 'min:0'],
            'prefs' => ['sometimes', 'array'],
        ];
    }
}
