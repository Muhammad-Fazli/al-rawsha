<?php

namespace App\Services\Telegram;

use App\Enums\MessageKind;
use App\Enums\SourceKind;
use Carbon\CarbonImmutable;

/**
 * Reads a Telegram Desktop "Export chat history" file (result.json, machine-readable JSON).
 * Accepts one chat, or a full export with several chats (then a chat id must be chosen).
 *
 * Personal (1:1) chats and saved messages are refused: they hold other people's private
 * data and are never a teaching source (§J). Tip for big histories: untick media in the
 * Desktop export dialog so the file only holds text.
 */
final class ExportJsonReader implements SourceReader
{
    private const KINDS = [
        'public_channel' => SourceKind::Channel,
        'private_channel' => SourceKind::Channel,
        'public_supergroup' => SourceKind::Supergroup,
        'private_supergroup' => SourceKind::Supergroup,
        'private_group' => SourceKind::Group,
    ];

    /** @param array<string, mixed> $chat */
    private function __construct(private readonly array $chat) {}

    public static function fromFile(string $path, ?int $chatId = null): self
    {
        if (! is_file($path)) {
            throw new InvalidExportException("File not found: {$path}");
        }
        try {
            $data = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            throw new InvalidExportException('Not valid JSON: '.$e->getMessage());
        }
        if (! is_array($data)) {
            throw new InvalidExportException('Unexpected export shape.');
        }

        $chats = isset($data['chats']['list']) && is_array($data['chats']['list']) ? $data['chats']['list'] : [$data];
        $chats = array_values(array_filter($chats, fn ($c) => is_array($c) && isset($c['messages'], $c['type'])));
        if ($chats === []) {
            throw new InvalidExportException('No chat with messages found. Export a chat as "Machine-readable JSON".');
        }

        if ($chatId === null) {
            if (count($chats) > 1) {
                $list = implode(', ', array_map(fn ($c) => ($c['id'] ?? '?').' ('.($c['name'] ?? '?').')', $chats));
                throw new InvalidExportException("Export has several chats; pass the chat id: {$list}");
            }
            $chat = $chats[0];
        } else {
            $chat = collect($chats)->first(fn ($c) => (int) ($c['id'] ?? 0) === $chatId)
                ?? throw new InvalidExportException("Chat id {$chatId} is not in the export.");
        }

        if (! isset(self::KINDS[$chat['type']])) {
            throw new InvalidExportException("Chat type '{$chat['type']}' is not supported: only channels and groups are read.");
        }

        return new self($chat);
    }

    public function title(): string
    {
        return (string) ($this->chat['name'] ?? '');
    }

    public function peerId(): ?int
    {
        return isset($this->chat['id']) ? (int) $this->chat['id'] : null;
    }

    public function sourceKind(): SourceKind
    {
        return self::KINDS[$this->chat['type']];
    }

    public function messages(): iterable
    {
        foreach ($this->chat['messages'] as $m) {
            if (! is_array($m) || ($m['type'] ?? null) !== 'message' || ! isset($m['id'])) {
                continue; // service events (joins, pins, title changes)
            }

            yield new TelegramMessage(
                id: (int) $m['id'],
                date: $this->date($m),
                kind: $this->kind($m),
                text: $this->text($m['text'] ?? ''),
                replyTo: isset($m['reply_to_message_id']) ? (int) $m['reply_to_message_id'] : null,
                authorKey: isset($m['from_id']) ? (string) $m['from_id'] : null,
                forwarded: isset($m['forwarded_from']),
            );
        }
    }

    /** @param array<string, mixed> $m */
    private function date(array $m): CarbonImmutable
    {
        if (isset($m['date_unixtime'])) {
            return CarbonImmutable::createFromTimestampUTC((int) $m['date_unixtime']);
        }

        return CarbonImmutable::parse($m['date'] ?? 'now', 'UTC');
    }

    /** @param array<string, mixed> $m */
    private function kind(array $m): MessageKind
    {
        if (isset($m['poll'])) {
            return MessageKind::Poll;
        }
        if (isset($m['photo'])) {
            return MessageKind::Photo;
        }

        return match ($m['media_type'] ?? null) {
            'voice_message' => MessageKind::Voice,
            'audio_file' => MessageKind::Audio,
            'video_file', 'video_message', 'animation' => MessageKind::Video,
            'sticker' => MessageKind::Other,
            null => isset($m['file']) ? MessageKind::Document : MessageKind::Text,
            default => MessageKind::Other,
        };
    }

    /** Export text is a string, or a list mixing strings and {type, text} entity parts. */
    private function text(mixed $text): string
    {
        if (is_string($text)) {
            return $text;
        }
        if (! is_array($text)) {
            return '';
        }

        return implode('', array_map(
            fn ($part) => is_string($part) ? $part : (string) ($part['text'] ?? ''),
            $text,
        ));
    }
}
