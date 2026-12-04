<?php

namespace App\Http\Requests\Study;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** POST /me/reviews (API.md §3.5). `at` may be up to 7 days old (offline queue, G2-02); future times become now. */
class ReviewRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'client_event_id' => ['required', 'uuid'],
            'item' => ['required', 'string', 'max:16', Rule::exists('items', 'public_id')],
            'grade' => ['required', Rule::in(['know', 'review', 'hard'])],
            'at' => ['required', 'date', 'after_or_equal:'.now()->subDays(7)->toIso8601String()],
            'round' => ['required', 'array'],
            'round.uuid' => ['required', 'uuid'],
            'round.deck' => ['required', Rule::in(['due', 'lesson', 'saved', 'level'])],
            'round.lesson' => ['required_if:round.deck,lesson', 'nullable', 'string', 'regex:/^\d{1,2}-\d{1,2}$/'],
            'round.level' => ['required_if:round.deck,level', 'nullable', 'integer', 'between:1,9'],
        ];
    }

    public function messages(): array
    {
        return ['at.after_or_equal' => 'این ارزیابی بیش از ۷ روز پیش انجام شده و دیگر ثبت نمی‌شود.'];
    }

    /** The review as the service needs it, with `at` in UTC and never in the future. */
    public function review(): array
    {
        $at = CarbonImmutable::parse($this->validated('at'))->utc();

        return [...$this->validated(), 'at' => $at->isFuture() ? CarbonImmutable::now('UTC') : $at];
    }
}
