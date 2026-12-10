<?php

// The Filament admin panel (D-16, D-42). The learner API keeps the app locale; only the panel switches.
return [
    'path' => env('ADMIN_PATH', 'admin'),
    'locale' => env('ADMIN_LOCALE', 'fa'),
    'brand_name' => env('ADMIN_BRAND_NAME', 'پنل الروشه'),

    // The analytics dashboard (D-47): selectable periods in days, and the length of the word lists.
    'analytics' => [
        'periods' => [7, 30, 90],
        'default_period' => 30,
        'top_words' => 20,
    ],

    // The content inbox (D-48): export ZIPs of the Telegram collector bot (alrawsha-bot).
    'inbox' => [
        'bot_schema_versions' => [1, 2], // manifest.json "schema_version" values this reader understands
        'chapters_since_version' => 2, // from this version chapters.new.json is part of the export
        'new_book_cover' => ['#1f6f8b', '#0b3a4a'], // cover colours of a book created for a bot story
        'max_upload_kb' => 12 * 1024, // Livewire's default limit for temporary uploads
        'max_json_bytes' => 20 * 1024 * 1024, // per file read from the ZIP
    ],
];
