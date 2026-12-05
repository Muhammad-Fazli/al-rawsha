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
];
