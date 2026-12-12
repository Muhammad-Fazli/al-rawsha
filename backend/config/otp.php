<?php

// Phone login codes (G1-04, G2-06). Values match the existing login UI (120 s resend timer).
return [
    'length' => 6,
    'ttl_seconds' => (int) env('OTP_TTL_SECONDS', 120),
    'max_attempts' => (int) env('OTP_MAX_ATTEMPTS', 5),

    // Rate limits for sending codes.
    'resend_seconds' => (int) env('OTP_RESEND_SECONDS', 120),
    'per_phone_per_hour' => (int) env('OTP_PER_PHONE_PER_HOUR', 5),
    'per_ip_per_hour' => (int) env('OTP_PER_IP_PER_HOUR', 20),

    // SMS delivery (D-19): "log" (development only, refused in production) or "kavenegar".
    'sms_driver' => env('SMS_DRIVER', 'log'),

    // Kavenegar Verify Lookup: the template is made and approved in the Kavenegar panel, with %token for the code.
    'kavenegar' => [
        'api_key' => env('KAVENEGAR_API_KEY'),
        'template' => env('KAVENEGAR_OTP_TEMPLATE'),
    ],
];
