<?php

use App\Enums\PanelRole;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

// D-42: the admin panel has two roles (admin, native), so the boolean `is_admin` (G1-05) becomes a nullable role.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('panel_role', 16)->nullable()->after('settings')->index();
        });

        DB::table('users')->where('is_admin', true)->update(['panel_role' => PanelRole::Admin->value]);

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('is_admin');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('is_admin')->default(false)->after('settings');
        });

        DB::table('users')->where('panel_role', PanelRole::Admin->value)->update(['is_admin' => true]);

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['panel_role']);
            $table->dropColumn('panel_role');
        });
    }
};
