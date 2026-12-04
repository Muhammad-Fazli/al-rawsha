<?php

return [
    // Where `content:import` reads the course JSON (the frontend's src/data by default).
    'source' => env('CONTENT_SOURCE_PATH', base_path('../src/data')),
];
