<?php

namespace App\Services\Telegram;

/** A way to get messages out of Telegram. Export JSON today; MTProto/Bot later. */
interface SourceReader
{
    /** @return iterable<TelegramMessage> real messages only (service events are skipped), in file order */
    public function messages(): iterable;
}
