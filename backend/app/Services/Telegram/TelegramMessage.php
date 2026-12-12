<?php

namespace App\Services\Telegram;

use App\Enums\MessageKind;
use Carbon\CarbonImmutable;

/**
 * One message as a reader hands it over, independent of where it came from.
 * Privacy (§J): no sender name/username/id is kept. `authorKey` is a transient,
 * in-memory value used only to group nearby messages into units; never persist it.
 */
final readonly class TelegramMessage
{
    public function __construct(
        public int $id,
        public CarbonImmutable $date,
        public MessageKind $kind,
        public string $text,
        public ?int $replyTo,
        public ?string $authorKey,
        public bool $forwarded,
    ) {}
}
