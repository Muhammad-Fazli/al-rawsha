<?php

namespace App\Http\Requests\Me;

use App\Models\Item;
use App\Services\QuizService;
use Illuminate\Foundation\Http\FormRequest;

/** POST /me/quiz (API.md §3.7): the learner's choices; grading happens on the server. */
class QuizRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'client_event_id' => ['required', 'uuid'],
            'lesson' => ['required', 'string', 'regex:/^\d{1,2}-\d{1,2}$/'],
            'answers' => ['required', 'array', 'min:1', 'max:'.QuizService::MAX_QUESTIONS],
            'answers.*.item' => ['required', 'string', 'max:'.Item::PUBLIC_ID_MAX_LENGTH],
            'answers.*.dir' => ['required', 'in:ar_fa,fa_ar'],
            'answers.*.choice' => ['required', 'string', 'max:255'],
        ];
    }
}
