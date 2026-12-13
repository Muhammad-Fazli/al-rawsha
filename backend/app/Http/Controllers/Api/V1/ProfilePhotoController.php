<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Me\ProfilePhotoRequest;
use App\Services\ProfilePhoto;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The user's own uploaded photo (D-37). Stored privately; only its owner can fetch it. */
class ProfilePhotoController extends Controller
{
    public function store(ProfilePhotoRequest $request, ProfilePhoto $photo): Response
    {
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
