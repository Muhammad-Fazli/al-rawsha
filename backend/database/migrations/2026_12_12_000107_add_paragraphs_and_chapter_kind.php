<?php

use App\Enums\InboxEntryKind;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Chapters written as reading text (D-51): paragraphs on book_chapters, and the inbox's chapter kind. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('book_chapters', function (Blueprint $table) {
            $table->json('paragraphs')->nullable()->after('title_fa');
        });

        // A fresh database already has the full list (see the inbox tables migration); older MySQL ones need it widened.
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            $kinds = collect(InboxEntryKind::cases())->map(fn ($k) => "'{$k->value}'")->join(',');
            DB::statement("ALTER TABLE inbox_entries MODIFY kind ENUM({$kinds}) NOT NULL");
        }
    }

    public function down(): void
    {
        Schema::table('book_chapters', fn (Blueprint $table) => $table->dropColumn('paragraphs'));
    }
};
