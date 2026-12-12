<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// D-53 — a topic is split into sub-topics (ordered [{slug, title}], kept on the topic), a word names its
// sub-topic by slug, and a repeated word or a verb's other form points to the one word shown for it
// (`vocab_parent`, a public id). Lessons keep every item; only the Words section folds the repeats.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('topics', function (Blueprint $table) {
            $table->json('subtopics')->nullable()->after('icon');
        });

        Schema::table('items', function (Blueprint $table) {
            $table->string('subtopic', 40)->nullable()->after('topic_id');
            $table->string('vocab_parent', 40)->nullable()->after('subtopic');
        });
    }

    public function down(): void
    {
        Schema::table('items', function (Blueprint $table) {
            $table->dropColumn(['subtopic', 'vocab_parent']);
        });

        Schema::table('topics', function (Blueprint $table) {
            $table->dropColumn('subtopics');
        });
    }
};
