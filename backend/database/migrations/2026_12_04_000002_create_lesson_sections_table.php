<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.1 — the lesson-notes step: dialogues, grammar notes and passages.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lesson_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');
            $table->enum('type', ['dialogue', 'grammar', 'passage']);
            $table->string('title', 150);
            $table->unsignedTinyInteger('grammar_cat')->nullable(); // index into the frontend's GRAMMAR_CATS
            $table->json('body');
            $table->timestamps();

            $table->unique(['lesson_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_sections');
    }
};
