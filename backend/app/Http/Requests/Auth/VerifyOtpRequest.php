<?php

namespace App\Http\Requests\Auth;

use App\Support\Phone;
use Illuminate\Foundation\Http\FormRequest;

class VerifyOtpRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'phone' => Phone::normalize($this->input('phone')),
            'code' => Phone::digits($this->input('code')),
        ]);
    }

    public function rules(): array
    {
        return [
            'phone' => ['required', 'regex:'.Phone::PATTERN],
            'code' => ['required', 'digits:'.config('otp.length')],
            // Present ⇒ an API token for non-browser clients (G2-07); absent ⇒ a session cookie (web).
            'device_name' => ['nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'شماره باید ۱۱ رقم باشد و با ۰۹ شروع شود.',
            'code.digits' => 'کد باید '.config('otp.length').' رقم باشد.',
        ];
    }
}
