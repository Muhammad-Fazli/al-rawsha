<?php

namespace App\Services\Content;

use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Saves card pictures (D-43): scales the longest side down to the configured size, runs the
 * ImageEnhancer, and stores WebP on the content images disk. Settings: config/content.php "images".
 */
class CardImageStore
{
    public function __construct(private readonly ImageEnhancer $enhancer) {}

    /** @return string the stored path, relative to the disk */
    public function store(UploadedFile $file): string
    {
        $image = @imagecreatefromstring((string) file_get_contents($file->getRealPath()));
        if (! $image instanceof GdImage) {
            throw new InvalidArgumentException('The file is not a readable image.');
        }

        $image = $this->enhancer->enhance($this->fit($image, (int) $this->config('max_side_px')));
        imagepalettetotruecolor($image);
        imagesavealpha($image, true);

        ob_start();
        imagewebp($image, null, (int) $this->config('webp_quality'));
        $bytes = (string) ob_get_clean();

        $path = trim($this->config('directory'), '/').'/'.Str::ulid()->toBase32().'.webp';
        $this->disk()->put($path, $bytes, 'public');

        return $path;
    }

    public function delete(string $path): void
    {
        $this->disk()->delete($path);
    }

    private function fit(GdImage $image, int $maxSide): GdImage
    {
        $width = imagesx($image);
        $height = imagesy($image);
        if (max($width, $height) <= $maxSide) {
            return $image;
        }

        $scale = $maxSide / max($width, $height);

        return imagescale($image, (int) round($width * $scale), (int) round($height * $scale));
    }

    private function disk()
    {
        return Storage::disk($this->config('disk'));
    }

    private function config(string $key): mixed
    {
        return config("content.images.{$key}");
    }
}
