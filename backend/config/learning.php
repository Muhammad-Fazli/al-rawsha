<?php

// Learning rules, identical to the frontend's src/lib/store.js (D-02, D-04, D-20, D-22, D-31, D-34).
return [
    'timezone' => 'Asia/Tehran', // a "day" for streaks and activity (D-21)
    'streak_lookback_years' => 2, // how far back the streak is counted
    'activity_window_days' => 90, // days of activity in /me/state, today included

    'points' => ['lesson' => 10, 'word' => 5, 'quiz' => 10, 'review_round' => 5, 'practice_round' => 10],

    // Growth stages («مرحله»): minimum total points for stage 1, 2, …
    'stages' => [0, 50, 150, 300, 500, 800],

    'boxes' => 5,        // Leitner boxes 1..boxes
    'learned_box' => 3,

    // «اخیراً دیده شده»: how many words are kept per learner.
    'recent_max' => 20,
    'quiz_pass' => 70,

    // Leitner intervals in days for boxes 1..5; 0 means 10 minutes.
    'intervals' => [0, 1, 3, 7, 16],
    'retry_minutes' => 10, // «hard» cards and the 0-day interval come back after this long

    'daily_round_cap' => ['review' => 5, 'practice' => 5],

    // Profile photo upload limits (D-37); also mirrored by the frontend's ProfileDetails.
    'photo' => ['max_kb' => 2048, 'mimes' => ['jpg', 'jpeg', 'png', 'webp'], 'min_px' => 64, 'max_px' => 6000],

    // Preset avatar keys (src/pages/Profile.jsx AVATARS).
    'avatars' => ['arch', '07-falcon', '01-tea', '02-dallah', '03-tagine', '04-lantern', '05-oud', '06-camel',
        '08-cat', '09-palm', '10-dhow', '11-star', '12-moon'],
];
