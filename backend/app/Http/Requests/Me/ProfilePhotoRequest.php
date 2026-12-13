<?php

namespace App\Http\Requests\Me;

use Illuminate\Foundation\Http\FormRequest;

/** POST /me/photo (D-37). The limits live in config('learning.photo'). */
class ProfilePhotoRequest extends FormRequest
{
    public function rules(): array
    {
        $photo = config('learning.photo');

        return ['photo' => ['required', 'file', 'mimes:'.implode(',', $photo['mimes']), 'max:'.$photo['max_kb'],
            "dimensions:min_width={$photo['min_px']},min_height={$photo['min_px']},max_width={$photo['max_px']},max_height={$photo['max_px']}"]];
    }

    public function messages(): array
    {
        $photo = config('learning.photo');
        $fa = fn (int $n) => strtr((string) $n, ['0' => '۰', '1' => '۱', '2' => '۲', '3' => '۳', '4' => '۴', '5' => '۵', '6' => '۶', '7' => '۷', '8' => '۸', '9' => '۹']);

        return [
            'photo.mimes' => 'فقط عکس jpg، png یا webp.',
            'photo.max' => 'حجم عکس حداکثر '.$fa(intdiv($photo['max_kb'], 1024)).' مگابایت است.',
            'photo.dimensions' => 'عکس باید دست‌کم '.$fa($photo['min_px']).' و حداکثر '.$fa($photo['max_px']).' پیکسل باشد.',
        ];
    }
}
