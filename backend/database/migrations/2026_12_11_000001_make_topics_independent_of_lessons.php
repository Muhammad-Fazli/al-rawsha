<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// D-52 — a word's topic is its own column, not a link between topics and lessons, and a word may
// belong to no lesson. `level_id` is set only for such lessonless words (a lesson word's level is
// its lesson's level), so there is never a second, possibly conflicting, level to keep in step.
return new class extends Migration
{
    public function up(): void
    {
        Schema::drop('lesson_topic');

        Schema::table('items', function (Blueprint $table) {
            $table->dropForeign(['lesson_id']);
            $table->unsignedBigInteger('lesson_id')->nullable()->change();
            $table->foreign('lesson_id')->references('id')->on('lessons')->restrictOnDelete();
            $table->foreignId('level_id')->nullable()->after('lesson_id')->constrained()->restrictOnDelete();
            $table->foreignId('topic_id')->nullable()->after('level_id')->constrained()->nullOnDelete();
            $table->json('example_translations')->nullable()->after('examples'); // Persian, parallel to `examples`
        });
    }

    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->dropColumn('example_translations');
            $table->dropConstrainedForeignId('topic_id');
            $table->dropConstrainedForeignId('level_id');
            $table->dropForeign(['lesson_id']);
            $table->unsignedBigInteger('lesson_id')->nullable(false)->change();
            $table->foreign('lesson_id')->references('id')->on('lessons')->restrictOnDelete();
        });

        Schema::create('lesson_topic', function (Blueprint $table) {
            $table->foreignId('topic_id')->constrained()->cascadeOnDelete();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->unsignedSmallInteger('position');

            $table->primary(['topic_id', 'lesson_id']);
        });
    }
};
