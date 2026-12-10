<?php

use App\Enums\ContentStatus;
use App\Enums\WordRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * Everything the app shows becomes editable in the panel (D-50). Until now these lived only in the
 * frontend's code:
 * - phrase_categories: groups of idioms and sentences (items.phrase_category_id).
 * - grammar_categories: names of the grammar groups; `number` is lesson_sections.grammar_cat.
 * - items.role: the noun / particle / verb tag shown on a word.
 * - characters: the people in lesson dialogues and books (look = avatar drawing values).
 * - shelves, books, book_chapters: the Reading bookshelf.
 * All of them follow the draft → publish lifecycle (D-44) and are hidden, never deleted.
 */
return new class extends Migration
{
    public function up(): void
    {
        $status = fn (Blueprint $table) => $table->enum('status', ContentStatus::values())->default(ContentStatus::Published->value)->index();

        Schema::create('phrase_categories', function (Blueprint $table) use ($status) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('title', 100);
            $table->unsignedSmallInteger('position')->default(0);
            $status($table);
            $table->timestamps();
        });

        Schema::create('grammar_categories', function (Blueprint $table) use ($status) {
            $table->id();
            $table->unsignedTinyInteger('number')->unique();
            $table->string('title', 100);
            $table->unsignedSmallInteger('position')->default(0);
            $status($table);
            $table->timestamps();
        });

        Schema::table('items', function (Blueprint $table) {
            $table->foreignId('phrase_category_id')->nullable()->after('lesson_id')->constrained()->nullOnDelete();
            $table->enum('role', WordRole::values())->nullable()->after('kind');
        });

        Schema::create('characters', function (Blueprint $table) use ($status) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('name', 60);
            $table->boolean('name_is_arabic')->default(false);
            $table->json('look');
            $table->string('photo')->nullable();
            $table->string('photo_position', 30)->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $status($table);
            $table->timestamps();
        });

        Schema::create('shelves', function (Blueprint $table) use ($status) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->string('title', 100);
            $table->string('subtitle')->nullable();
            $table->unsignedSmallInteger('position')->default(0);
            $status($table);
            $table->timestamps();
        });

        Schema::create('books', function (Blueprint $table) use ($status) {
            $table->id();
            $table->string('slug', 40)->unique();
            $table->foreignId('shelf_id')->constrained()->restrictOnDelete();
            $table->string('title', 150);
            $table->string('title_fa', 150);
            $table->text('blurb')->nullable();
            $table->json('cover');
            $table->json('people');
            $table->unsignedSmallInteger('position')->default(0);
            $status($table);
            $table->timestamps();
        });

        Schema::create('book_chapters', function (Blueprint $table) use ($status) {
            $table->id();
            $table->foreignId('book_id')->constrained()->restrictOnDelete();
            $table->unsignedSmallInteger('number');
            $table->string('title', 200);
            $table->string('title_fa', 200);
            $table->json('answers')->nullable();
            $table->json('words')->nullable();
            $table->json('quiz')->nullable();
            $status($table);
            $table->timestamps();

            $table->unique(['book_id', 'number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('book_chapters');
        Schema::dropIfExists('books');
        Schema::dropIfExists('shelves');
        Schema::dropIfExists('characters');
        Schema::table('items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('phrase_category_id');
            $table->dropColumn('role');
        });
        Schema::dropIfExists('grammar_categories');
        Schema::dropIfExists('phrase_categories');
    }
};
