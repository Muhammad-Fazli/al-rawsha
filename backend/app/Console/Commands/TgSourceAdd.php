<?php

namespace App\Console\Commands;

use App\Enums\SourceAccess;
use App\Enums\SourceKind;
use App\Models\TgSource;
use Illuminate\Console\Command;

/** Registers a source. Created inactive; a permission basis is mandatory (§J). */
class TgSourceAdd extends Command
{
    protected $signature = 'tg:source-add
        {title : display name}
        {--kind=channel : channel|group|supergroup|export}
        {--access=export : export|mtproto|bot}
        {--peer= : Telegram chat id}
        {--username= : public username, without the at sign}
        {--basis= : why we may use this source (required)}
        {--protected : the owner turned on restrict-saving-content}';

    protected $description = 'Register a Telegram source (inactive until you activate it)';

    public function handle(): int
    {
        $kind = SourceKind::tryFrom((string) $this->option('kind'));
        $access = SourceAccess::tryFrom((string) $this->option('access'));
        $basis = trim((string) $this->option('basis'));
        if (! $kind || ! $access) {
            $this->error('Invalid --kind or --access.');

            return self::FAILURE;
        }
        if ($basis === '') {
            $this->error('--basis is required: say why this source may be used (owner permission, own channel, ...).');

            return self::FAILURE;
        }
        $peer = $this->option('peer');
        if ($peer !== null && TgSource::where('tg_peer_id', (int) $peer)->exists()) {
            $this->error('A source with this chat id already exists.');

            return self::FAILURE;
        }

        $source = TgSource::create([
            'title' => $this->argument('title'),
            'kind' => $kind,
            'access' => $access,
            'tg_peer_id' => $peer !== null ? (int) $peer : null,
            'username' => $this->option('username'),
            'is_protected_content' => (bool) $this->option('protected'),
            'permission_basis' => $basis,
            // Nothing is read until a human turns the source on.
            'is_active' => false,
        ]);
        $this->info("Source #{$source->id} registered (inactive).");

        return self::SUCCESS;
    }
}
