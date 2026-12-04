<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.1 — levels and lessons. A lesson is addressed publicly as "{level}-{number}".
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('levels', function (Blueprint $table) {
            $table->id();
            $table->unsignedTinyInteger('number')->unique();
            $table->string('title', 100);
            $table->text('intro')->nullable();
            $table->timestamps();
        });

        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('level_id')->constrained()->restrictOnDelete();
            $table->unsignedTinyInteger('number');
            $table->string('title', 150);
            $table->text('intro')->nullable();
            $table->json('free_steps'); // D-24
            $table->timestamps();

            $table->unique(['level_id', 'number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('lessons');
        Schema::dropIfExists('levels');
    }
};
