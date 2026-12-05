<?php

use App\Enums\InboxEntryKind;
use App\Enums\ReviewStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/*
 * D-48: the content inbox. Entries arrive in batches (for now the export ZIP of the Telegram
 * collector bot; later the Telegram pipeline) and wait for an admin. Approving adds them to their
 * lesson as drafts (D-44). `payload` is already in the shape of the items / lesson_sections columns.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('inbox_batches', function (Blueprint $table) {
            $table->id();
            $table->string('origin', 32);
            $table->string('file_name');
            $table->char('checksum', 64)->unique(); // the same file is never imported twice
            $table->json('counts');
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('inbox_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('batch_id')->constrained('inbox_batches')->cascadeOnDelete();
            $table->string('external_key', 64)->unique(); // "{origin}:{id there}": an entry is imported once
            $table->enum('kind', array_column(InboxEntryKind::cases(), 'value'));
            $table->foreignId('lesson_id')->nullable()->constrained()->nullOnDelete(); // null: the admin picks one
            $table->foreignId('item_id')->nullable()->constrained()->nullOnDelete(); // merge target, or a similar word
            $table->json('payload');
            $table->enum('status', array_column(ReviewStatus::cases(), 'value'))
                ->default(ReviewStatus::Pending->value)->index();
            $table->nullableMorphs('result'); // the item or section an approval created or changed
            $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('review_note')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('inbox_entries');
        Schema::dropIfExists('inbox_batches');
    }
};
