<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.1 — topics group lessons by theme (previously hard-coded in src/lib/data.js).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('topics', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 50)->unique();
            $table->string('title', 100);
            $table->string('icon', 50);
            $table->unsignedSmallInteger('position');
            $table->timestamps();
        });

        Schema::create('lesson_topic', function (Blueprint $table) {
            $table->foreignId('topic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');

            $table->primary(['topic_id', 'lesson_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lesson_topic');
        Schema::dropIfExists('topics');
    }
};
