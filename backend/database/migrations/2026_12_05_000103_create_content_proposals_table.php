<?php

use App\Enums\ProposalKind;
use App\Enums\ProposalStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// D-45: corrections proposed by natives; an admin approves (into the draft) or rejects them.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_proposals', function (Blueprint $table) {
            $table->id();
            $table->morphs('proposable');
            $table->enum('kind', array_column(ProposalKind::cases(), 'value'));
            $table->json('original');
            $table->json('proposed');
            $table->text('note')->nullable();
            $table->enum('status', array_column(ProposalStatus::cases(), 'value'))
                ->default(ProposalStatus::Pending->value)->index();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('reviewer_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('review_note')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('content_proposals');
    }
};
