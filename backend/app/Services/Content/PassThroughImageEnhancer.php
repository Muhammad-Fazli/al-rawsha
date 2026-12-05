<?php

namespace App\Services\Content;

use GdImage;

/** The default: no AI service is connected yet, so pictures are kept as uploaded. */
class PassThroughImageEnhancer implements ImageEnhancer
{
    public function enhance(GdImage $image): GdImage
    {
        return $image;
    }
}
