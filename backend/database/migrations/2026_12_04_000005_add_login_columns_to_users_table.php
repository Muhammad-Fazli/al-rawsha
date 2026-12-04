<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// API.md §1.2 — learners sign in by phone (OTP) or Google (G1-02); only admins use email + password (G1-05).
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('name', 100)->nullable()->change();
            $table->string('email', 191)->nullable()->change();
            $table->string('password')->nullable()->change();

            $table->string('phone', 11)->nullable()->unique()->after('name');
            $table->timestamp('phone_verified_at')->nullable()->after('phone');
            $table->string('google_id', 64)->nullable()->unique()->after('phone_verified_at');
            $table->string('avatar', 32)->default('arch')->after('email_verified_at');
            $table->json('settings')->nullable()->after('avatar');
            $table->boolean('is_admin')->default(false)->after('settings');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['phone', 'phone_verified_at', 'google_id', 'avatar', 'settings', 'is_admin']);
        });
    }
};
