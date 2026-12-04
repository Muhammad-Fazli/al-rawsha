<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Support\Shamsi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The signed-in user's own account (never shown to other users — D-40).
 *
 * @mixin User
 */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'phone' => $this->phone,
            'google' => ['linked' => $this->google_id !== null, 'email' => $this->google_id ? $this->email : null],
            'avatar' => $this->avatar,
            // Cache-busting version so a new photo shows at once; null = use the preset avatar.
            'photo_url' => $this->photo_path ? route('me.photo', ['v' => substr(md5($this->photo_path), 0, 8)]) : null,
            'province' => $this->province?->name,
            'city' => $this->city ? ['code' => $this->city->code, 'name' => $this->city->name] : null,
            'birth_year' => $this->birth_year,
            'age' => Shamsi::age($this->birth_year),
            'settings' => (object) ($this->settings ?? []),
        ];
    }
}
