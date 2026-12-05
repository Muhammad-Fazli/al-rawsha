<?php

namespace App\Services\Content;

use GdImage;

/**
 * Optional step that improves a card picture before it is saved (D-43: AI enhancement later).
 * Bind a real implementation in AppServiceProvider once a service and API key are chosen.
 */
interface ImageEnhancer
{
    public function enhance(GdImage $image): GdImage;
}
