<?php

namespace App\Http\Requests\Auth;

use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SendOtpRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge(['phone' => Phone::normalize($this->input('phone')), 'purpose' => $this->input('purpose', 'login')]);
    }

    public function rules(): array
    {
        return [
            'phone' => ['required', 'regex:'.Phone::PATTERN],
            // "link" (adding a phone to a Google account, D-14) arrives with Google sign-in (stage 8).
            'purpose' => ['required', Rule::in(['login'])],
        ];
    }

    public function messages(): array
    {
        return ['phone.regex' => 'شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.'];
    }
}
