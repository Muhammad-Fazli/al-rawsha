<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.3 — review/practice rounds (D-20) and the card review log (D-22). Stage 5.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_rounds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->char('uuid', 36);
            $table->enum('deck', ['due', 'lesson', 'saved', 'level']);
            $table->enum('kind', ['review', 'practice']);
            $table->foreignId('lesson_id')->nullable()->constrained()->nullOnDelete();
            $table->unsignedTinyInteger('level_number')->nullable();
            $table->unsignedSmallInteger('reviews_count')->default(0);
            $table->timestamp('finished_at')->nullable();
            $table->unsignedTinyInteger('points')->default(0);
            $table->timestamps();

            $table->unique(['user_id', 'uuid']);
        });

        Schema::create('srs_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->foreignId('study_round_id')->nullable()->constrained()->nullOnDelete();
            $table->char('client_event_id', 36);
            $table->enum('grade', ['know', 'review', 'hard']);
            $table->unsignedTinyInteger('box_before');
            $table->unsignedTinyInteger('box_after');
            // Points this review earned (a word reaching "learned" for the first time), so a resent
            // review can answer exactly as the first time did (G3-19).
            $table->unsignedTinyInteger('points')->default(0);
            $table->timestamp('reviewed_at');
            $table->date('day');
            $table->timestamp('created_at')->nullable();

            $table->unique(['user_id', 'client_event_id']);
            $table->index(['user_id', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('srs_reviews');
        Schema::dropIfExists('study_rounds');
    }
};
