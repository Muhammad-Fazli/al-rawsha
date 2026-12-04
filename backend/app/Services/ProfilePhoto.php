<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * A user's own profile photo (D-37): centre-cropped to a 256×256 WebP with GD and stored on the
 * private "local" disk. Re-encoding also drops any metadata (e.g. GPS) from the original file.
 */
class ProfilePhoto
{
    private const SIZE = 256;

    public function store(User $user, UploadedFile $file): void
    {
        $src = @imagecreatefromstring($file->get());
        if (! $src) {
            throw new RuntimeException('Unreadable image.');
        }
        $w = imagesx($src);
        $h = imagesy($src);
        $side = min($w, $h);
        $dst = imagecreatetruecolor(self::SIZE, self::SIZE);
        imagecopyresampled($dst, $src, 0, 0, intdiv($w - $side, 2), intdiv($h - $side, 2), self::SIZE, self::SIZE, $side, $side);

        ob_start();
        imagewebp($dst, null, 82);
        $bytes = ob_get_clean();

        $path = 'profile-photos/'.$user->id.'-'.Str::random(16).'.webp';
        Storage::disk('local')->put($path, $bytes);
        $this->delete($user);
        $user->forceFill(['photo_path' => $path])->save();
    }

    public function delete(User $user): void
    {
        if ($user->photo_path) {
            Storage::disk('local')->delete($user->photo_path);
            $user->forceFill(['photo_path' => null])->save();
        }
    }
}
