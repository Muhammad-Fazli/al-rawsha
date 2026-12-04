<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

/** A wrong or unusable one-time code (API.md §3.2): 422 otp_invalid / otp_expired. */
class OtpFailed extends Exception
{
    private function __construct(public readonly string $reason, public readonly int $attemptsLeft, string $message)
    {
        parent::__construct($message);
    }

    public static function invalid(int $attemptsLeft): self
    {
        return new self('otp_invalid', $attemptsLeft, 'کد واردشده درست نیست.');
    }

    public static function expired(): self
    {
        return new self('otp_expired', 0, 'این کد دیگر معتبر نیست؛ کد جدید بگیر.');
    }

    public function render(): JsonResponse
    {
        return response()->json(['message' => $this->getMessage(), 'code' => $this->reason, 'attempts_left' => $this->attemptsLeft], 422);
    }
}
