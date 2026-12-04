<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.3 / §3.4a — «اخیراً دیده شده»: the last words a learner opened (G3-25).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('recent_items', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('item_id')->constrained()->cascadeOnDelete();
            $table->timestamp('viewed_at');

            $table->primary(['user_id', 'item_id']);
            $table->index(['user_id', 'viewed_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('recent_items');
    }
};
