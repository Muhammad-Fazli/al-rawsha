<?php

namespace Tests\Feature\Telegram;

use App\Enums\MessageKind;
use App\Enums\SourceKind;
use App\Services\Telegram\ExportJsonReader;
use App\Services\Telegram\InvalidExportException;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

class ExportJsonReaderTest extends TestCase
{
    private string $dir;

    protected function setUp(): void
    {
        parent::setUp();
        $this->dir = storage_path('framework/testing/tg-'.uniqid());
        File::ensureDirectoryExists($this->dir);
    }

    protected function tearDown(): void
    {
        File::deleteDirectory($this->dir);
        parent::tearDown();
    }

    private function write(array $data): string
    {
        $path = $this->dir.'/result.json';
        file_put_contents($path, json_encode($data, JSON_UNESCAPED_UNICODE));

        return $path;
    }

    private function chat(string $type = 'public_channel', int $id = 777): array
    {
        return ['name' => 'قناة', 'type' => $type, 'id' => $id, 'messages' => [
            ['id' => 1, 'type' => 'service', 'date' => '2024-01-01T10:00:00', 'action' => 'create_channel'],
            ['id' => 2, 'type' => 'message', 'date' => '2024-01-02T10:00:00', 'date_unixtime' => '1704189600', 'from_id' => 'user1', 'text' => 'بكرا منشوف'],
            ['id' => 3, 'type' => 'message', 'date' => '2024-01-02T10:01:00', 'reply_to_message_id' => 2, 'from_id' => 'user1',
                'text' => ['فردا ', ['type' => 'bold', 'text' => 'می‌بینیم']]],
            ['id' => 4, 'type' => 'message', 'date' => '2024-01-02T10:02:00', 'photo' => '(File not included)', 'text' => ''],
            ['id' => 5, 'type' => 'message', 'date' => '2024-01-02T10:03:00', 'media_type' => 'voice_message', 'text' => '', 'forwarded_from' => 'X'],
            ['id' => 6, 'type' => 'message', 'date' => '2024-01-02T10:04:00', 'media_type' => 'sticker', 'text' => ''],
            ['id' => 7, 'type' => 'message', 'date' => '2024-01-02T10:05:00', 'file' => 'a.pdf', 'text' => 'pdf'],
        ]];
    }

    public function test_reads_messages_and_skips_service_events(): void
    {
        $reader = ExportJsonReader::fromFile($this->write($this->chat()));
        $messages = iterator_to_array($reader->messages(), false);

        $this->assertSame('قناة', $reader->title());
        $this->assertSame(777, $reader->peerId());
        $this->assertSame(SourceKind::Channel, $reader->sourceKind());
        $this->assertSame([2, 3, 4, 5, 6, 7], array_map(fn ($m) => $m->id, $messages));
        $this->assertSame('بكرا منشوف', $messages[0]->text);
        $this->assertSame('2024-01-02 10:00:00', $messages[0]->date->toDateTimeString());
    }

    public function test_flattens_entity_text_and_keeps_replies(): void
    {
        $messages = iterator_to_array(ExportJsonReader::fromFile($this->write($this->chat()))->messages(), false);

        $this->assertSame('فردا می‌بینیم', $messages[1]->text);
        $this->assertSame(2, $messages[1]->replyTo);
    }

    public function test_maps_media_kinds(): void
    {
        $messages = iterator_to_array(ExportJsonReader::fromFile($this->write($this->chat()))->messages(), false);

        $this->assertSame(
            [MessageKind::Text, MessageKind::Text, MessageKind::Photo, MessageKind::Voice, MessageKind::Other, MessageKind::Document],
            array_map(fn ($m) => $m->kind, $messages),
        );
        $this->assertTrue($messages[3]->forwarded);
    }

    public function test_full_export_needs_a_chat_id(): void
    {
        $path = $this->write(['chats' => ['list' => [$this->chat('public_channel', 1), $this->chat('private_supergroup', 2)]]]);

        try {
            ExportJsonReader::fromFile($path);
            $this->fail('Expected an exception');
        } catch (InvalidExportException $e) {
            $this->assertStringContainsString('pass the chat id', $e->getMessage());
        }

        $reader = ExportJsonReader::fromFile($path, 2);
        $this->assertSame(SourceKind::Supergroup, $reader->sourceKind());
    }

    public function test_personal_chats_are_refused(): void
    {
        $this->expectException(InvalidExportException::class);
        $this->expectExceptionMessage('not supported');
        ExportJsonReader::fromFile($this->write($this->chat('personal_chat')));
    }

    public function test_rejects_bad_files(): void
    {
        $this->expectException(InvalidExportException::class);
        file_put_contents($this->dir.'/bad.json', '{nope');
        ExportJsonReader::fromFile($this->dir.'/bad.json');
    }

    public function test_inspect_command_reports_without_writing_to_the_database(): void
    {
        $this->artisan('tg:inspect-export', ['file' => $this->write($this->chat())])
            ->expectsOutputToContain('قناة')
            ->assertSuccessful();
    }

    public function test_inspect_command_fails_cleanly_on_personal_chat(): void
    {
        $this->artisan('tg:inspect-export', ['file' => $this->write($this->chat('personal_chat'))])
            ->assertFailed();
    }
}
