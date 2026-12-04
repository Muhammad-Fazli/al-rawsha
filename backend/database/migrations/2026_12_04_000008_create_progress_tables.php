<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.3 — lesson progress, active days (Asia/Tehran, D-21) and quiz results (D-31).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_progress', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('last_section')->default(0);
            $table->timestamp('last_opened_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'lesson_id']);
            $table->index(['user_id', 'last_opened_at']);
        });

        Schema::create('activity_days', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('day');
            $table->unsignedSmallInteger('reviews')->default(0);

            $table->primary(['user_id', 'day']);
        });

        Schema::create('quiz_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->char('client_event_id', 36);
            $table->unsignedTinyInteger('score');
            $table->unsignedTinyInteger('correct')->nullable(); // null for imported best scores (D-11)
            $table->unsignedTinyInteger('total')->nullable();
            $table->enum('source', ['app', 'import']);
            $table->timestamp('created_at')->nullable();

            $table->unique(['user_id', 'client_event_id']);
            $table->index(['user_id', 'lesson_id', 'score']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('quiz_results');
        Schema::dropIfExists('activity_days');
        Schema::dropIfExists('lesson_progress');
    }
};
