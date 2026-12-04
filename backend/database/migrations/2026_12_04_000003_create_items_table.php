<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.1 — words, idioms, sentences and verbs. public_id is frozen forever (D-23).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('items', function (Blueprint $table) {
            $table->id();
            $table->string('public_id', 16)->unique();
            $table->foreignId('lesson_id')->constrained()->restrictOnDelete();
            $table->enum('kind', ['word', 'idiom', 'sentence', 'verb']);
            $table->string('arabic', 255);
            $table->string('meaning', 255);
            $table->json('examples')->nullable();
            $table->string('plural', 64)->nullable();
            $table->string('verb_pattern', 128)->nullable();
            $table->unsignedInteger('rank');
            $table->timestamps();

            $table->index(['lesson_id', 'kind']);
            $table->index('rank');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('items');
    }
};
