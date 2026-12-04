<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'name' => $this->name,
            'phone' => $this->phone,
            'google' => ['linked' => $this->google_id !== null, 'email' => $this->google_id ? $this->email : null],
            'avatar' => $this->avatar,
            'settings' => (object) ($this->settings ?? []),
        ];
    }
}
