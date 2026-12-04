<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.3 — the points ledger (G1-07, G2-10) and the one-time device imports (D-11).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('score_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->enum('reason', ['lesson', 'word', 'quiz', 'review_round', 'practice_round']);
            $table->unsignedSmallInteger('points');
            $table->string('once_key', 64);
            $table->date('day');
            $table->timestamp('created_at')->nullable();

            $table->unique(['user_id', 'once_key']);
            $table->index(['user_id', 'reason', 'day']);
        });

        Schema::create('local_imports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->char('import_id', 36);
            $table->json('summary');
            $table->timestamp('created_at')->nullable();

            $table->unique(['user_id', 'import_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('local_imports');
        Schema::dropIfExists('score_events');
    }
};
