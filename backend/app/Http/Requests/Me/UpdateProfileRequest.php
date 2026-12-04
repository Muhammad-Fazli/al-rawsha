<?php

namespace App\Http\Requests\Me;

use App\Models\City;
use App\Support\Shamsi;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** PATCH /me — every field optional (D-40); send null to clear a field. */
class UpdateProfileRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        foreach (['first_name', 'last_name'] as $f) {
            if (is_string($this->input($f))) {
                $this->merge([$f => trim(preg_replace('/\s+/u', ' ', $this->input($f))) ?: null]);
            }
        }
    }

    public function rules(): array
    {
        $year = Shamsi::year();

        return [
            'first_name' => ['sometimes', 'nullable', 'string', 'max:50'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:50'],
            'avatar' => ['sometimes', Rule::in(config('learning.avatars'))],
            'province' => ['sometimes', 'nullable', 'string', Rule::exists('provinces', 'name')],
            'city' => ['sometimes', 'nullable', 'string', Rule::exists('cities', 'code')],
            'birth_year' => ['sometimes', 'nullable', 'integer', 'between:'.($year - 100).','.($year - 5)],
            'settings' => ['sometimes', 'array:theme,showFa'],
            'settings.theme' => ['sometimes', Rule::in(['system', 'light', 'dark'])],
            'settings.showFa' => ['sometimes', 'boolean'],
        ];
    }

    /** A city must belong to the chosen province (or to the one already saved). */
    public function after(): array
    {
        return [function (Validator $v) {
            $code = $this->input('city');
            if (! $code || $v->errors()->hasAny(['city', 'province'])) {
                return;
            }
            $province = $this->has('province') ? $this->input('province') : $this->user()->province?->name;
            if (City::where('code', $code)->first()?->province?->name !== $province) {
                $v->errors()->add('city', 'این شهر در استان انتخاب‌شده نیست.');
            }
        }];
    }

    public function messages(): array
    {
        return [
            'first_name.max' => 'نام حداکثر ۵۰ حرف است.',
            'last_name.max' => 'نام خانوادگی حداکثر ۵۰ حرف است.',
            'birth_year.between' => 'سال تولد را درست وارد کن (مثلاً ۱۳۷۵).',
            'province.exists' => 'این استان در فهرست نیست.',
            'city.exists' => 'این شهر در فهرست نیست.',
        ];
    }
}
