<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Used/expired login codes are not user data; clear them daily (OtpCode::prunable).
Schedule::command('model:prune')->daily();
