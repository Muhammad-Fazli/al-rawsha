<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// TELEGRAM_INTELLIGENCE.md §E — a Telegram channel/group we are allowed to read.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('tg_sources', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('kind', 20);              // channel | group | supergroup | export
            $table->string('access', 20);            // export | mtproto | bot
            $table->bigInteger('tg_peer_id')->nullable()->unique();
            $table->string('username')->nullable();
            $table->boolean('is_protected_content')->default(false);
            $table->text('permission_basis');        // required: why we may use this source
            $table->boolean('is_active')->default(false);
            $table->unsignedSmallInteger('sync_interval_min')->default(60);
            $table->unsignedBigInteger('cursor_message_id')->nullable();
            $table->timestamp('last_synced_at')->nullable();
            $table->text('last_error')->nullable();
            $table->unsignedSmallInteger('consecutive_failures')->default(0);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('tg_sources');
    }
};
