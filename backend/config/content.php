<?php

return [
    // Where `content:import` reads the course JSON (the frontend's src/data by default).
    'source' => env('CONTENT_SOURCE_PATH', base_path('../src/data')),

    // Reading bookshelf: shelf.json (shelves + books) and <book>/chNN.json chapters (D-50).
    // Every category without words, for the collector bot (content:categories, D-50).
    'categories_export' => env('CONTENT_CATEGORIES_EXPORT', base_path('../content/categories.json')),

    'books_source' => env('CONTENT_BOOKS_PATH', base_path('../content/books')),

    // Card pictures uploaded in the admin panel (D-43): stored as WebP, longest side capped.
    'images' => [
        'disk' => env('CONTENT_IMAGES_DISK', 'public'),
        'directory' => 'cards',
        'max_upload_kb' => 5120,
        'max_side_px' => 1024,
        'webp_quality' => 82,
    ],
];
