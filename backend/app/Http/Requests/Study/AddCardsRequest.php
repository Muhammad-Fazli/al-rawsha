<?php

namespace App\Http\Requests\Study;

use App\Models\Item;
use Illuminate\Foundation\Http\FormRequest;

/** POST /me/cards (API.md §3.5): item public ids to put in Leitner. */
class AddCardsRequest extends FormRequest
{
    public function rules(): array
    {
        return ['items' => ['required', 'array', 'min:1', 'max:500'], 'items.*' => ['string', 'max:'.Item::PUBLIC_ID_MAX_LENGTH]];
    }
}
