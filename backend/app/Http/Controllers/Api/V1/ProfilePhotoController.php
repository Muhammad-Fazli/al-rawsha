<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\ProfilePhoto;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The user's own uploaded photo (D-37). Stored privately; only its owner can fetch it. */
class ProfilePhotoController extends Controller
{
    public function store(Request $request, ProfilePhoto $photo): Response
    {
        $request->validate(
            ['photo' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:min_width=64,min_height=64,max_width=6000,max_height=6000']],
            [
                'photo.mimes' => 'فقط عکس jpg، png یا webp.',
                'photo.max' => 'حجم عکس حداکثر ۲ مگابایت است.',
                'photo.dimensions' => 'عکس باید دست‌کم ۶۴ و حداکثر ۶۰۰۰ پیکسل باشد.',
            ],
        );
        $photo->store($request->user(), $request->file('photo'));

        return response()->noContent();
    }

    public function show(Request $request): StreamedResponse|Response
    {
        $path = $request->user()->photo_path;
        if (! $path || ! Storage::disk('local')->exists($path)) {
            abort(404);
        }

        return Storage::disk('local')->response($path, null, [
            'Content-Type' => 'image/webp',
            'Cache-Control' => 'private, max-age=31536000, immutable', // the URL changes with the photo
        ]);
    }

    public function destroy(Request $request, ProfilePhoto $photo): Response
    {
        $photo->delete($request->user());

        return response()->noContent();
    }
}
