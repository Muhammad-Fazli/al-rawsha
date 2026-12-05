<?php

return [
    // Where `content:import` reads the course JSON (the frontend's src/data by default).
    'source' => env('CONTENT_SOURCE_PATH', base_path('../src/data')),

    // Card pictures uploaded in the admin panel (D-43): stored as WebP, longest side capped.
    'images' => [
        'disk' => env('CONTENT_IMAGES_DISK', 'public'),
        'directory' => 'cards',
        'max_upload_kb' => 5120,
        'max_side_px' => 1024,
        'webp_quality' => 82,
    ],
];
