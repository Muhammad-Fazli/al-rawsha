<?php

namespace Tests\Unit;

use App\Support\Phone;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class PhoneTest extends TestCase
{
    public static function numbers(): array
    {
        return [
            'plain' => ['09121234567', '09121234567'],
            'persian digits' => ['۰۹۱۲۱۲۳۴۵۶۷', '09121234567'],
            'arabic digits' => ['٠٩١٢١٢٣٤٥٦٧', '09121234567'],
            '+98 with spaces' => ['+98 912 123 4567', '09121234567'],
            '0098' => ['00989121234567', '09121234567'],
            '98' => ['989121234567', '09121234567'],
            'no leading zero' => ['9121234567', '09121234567'],
            'dashes' => ['0912-123-4567', '09121234567'],
        ];
    }

    #[DataProvider('numbers')]
    public function test_it_normalises_iranian_mobile_numbers(string $raw, string $expected): void
    {
        $this->assertSame($expected, Phone::normalize($raw));
        $this->assertMatchesRegularExpression(Phone::PATTERN, Phone::normalize($raw));
    }
}
