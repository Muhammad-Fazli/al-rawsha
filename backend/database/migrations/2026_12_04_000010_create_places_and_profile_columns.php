<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// D-36 … D-40 — optional, private profile: name, photo, province/city of Iran, birth year (Shamsi).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('provinces', function (Blueprint $table) {
            $table->id();
            $table->string('name', 40)->unique();
            $table->timestamps();
        });

        Schema::create('cities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('province_id')->constrained()->restrictOnDelete();
            $table->string('code', 10)->unique(); // official division code (src/data/iran-places.json)
            $table->string('name', 80);
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('first_name', 50)->nullable()->after('name');
            $table->string('last_name', 50)->nullable()->after('first_name');
            $table->string('photo_path')->nullable()->after('avatar'); // private disk; null = preset avatar
            $table->foreignId('province_id')->nullable()->after('photo_path')->constrained()->nullOnDelete();
            $table->foreignId('city_id')->nullable()->after('province_id')->constrained()->nullOnDelete();
            $table->unsignedSmallInteger('birth_year')->nullable()->after('city_id'); // Shamsi
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('city_id');
            $table->dropConstrainedForeignId('province_id');
            $table->dropColumn(['first_name', 'last_name', 'photo_path', 'birth_year']);
        });
        Schema::dropIfExists('cities');
        Schema::dropIfExists('provinces');
    }
};
