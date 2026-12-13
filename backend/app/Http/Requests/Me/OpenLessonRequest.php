<?php

namespace App\Http\Requests\Me;

use App\Enums\LessonStep;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

/** POST /lessons/{lesson}/open (API.md §3.6): the section the learner is on. */
class OpenLessonRequest extends FormRequest
{
    /** Checked before the body is validated, as the controller always did. */
    public function authorize(): bool
    {
        Gate::forUser($this->user())->authorize('useStep', [$this->route('lesson'), LessonStep::Lesson]);

        return true;
    }

    public function rules(): array
    {
        return ['section' => ['required', 'integer', 'min:0', 'max:999']];
    }
}
