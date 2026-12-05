<?php

use App\Enums\ContentStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/*
 * Admin content management (D-43, D-44):
 * - `status` on every content table; existing (imported) rows are published, the column default
 *   stays "published" so content:import keeps working, and the models start new rows as drafts.
 * - `position` orders lessons in a level and items in a lesson by hand. Lesson `number` stays the
 *   stable public key ("{level}-{number}"), so reordering never breaks progress or links.
 * - `image_path` holds a card picture.
 * - content_drafts: pending edits of published rows, one per row, applied on publish.
 * - content_revisions: who changed what, and when.
 */
return new class extends Migration
{
    private const CONTENT_TABLES = ['levels', 'lessons', 'lesson_sections', 'items', 'topics'];

    public function up(): void
    {
        foreach (self::CONTENT_TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->enum('status', ContentStatus::values())->default(ContentStatus::Published->value)->index();
            });
        }

        Schema::table('lessons', function (Blueprint $table) {
            $table->unsignedSmallInteger('position')->default(0)->after('number');
        });
        DB::table('lessons')->update(['position' => DB::raw('number')]);

        Schema::table('items', function (Blueprint $table) {
            $table->unsignedInteger('position')->default(0)->after('rank');
            $table->string('image_path')->nullable()->after('verb_pattern');
            $table->index(['lesson_id', 'position']);
        });
        DB::table('items')->update(['position' => DB::raw('`rank`')]);

        Schema::create('content_drafts', function (Blueprint $table) {
            $table->id();
            $table->morphs('draftable');
            $table->json('payload');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();

            $table->unique(['draftable_type', 'draftable_id']);
        });

        Schema::create('content_revisions', function (Blueprint $table) {
            $table->id();
            $table->morphs('revisionable');
            $table->string('action', 20);
            $table->json('changes')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_revisions');
        Schema::dropIfExists('content_drafts');

        Schema::table('items', function (Blueprint $table) {
            $table->dropIndex(['lesson_id', 'position']);
            $table->dropColumn(['position', 'image_path']);
        });
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropColumn('position');
        });

        foreach (self::CONTENT_TABLES as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropIndex(['status']);
                $table->dropColumn('status');
            });
        }
    }
};
