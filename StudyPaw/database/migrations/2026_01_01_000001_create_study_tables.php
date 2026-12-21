<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->unsignedSmallInteger('goal')->default(120);
            $t->unsignedSmallInteger('focus')->default(25);
            $t->unsignedSmallInteger('rest')->default(5);
            $t->string('thesis')->nullable();
        });
        Schema::create('study_items', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('kind', 16);
            $t->json('data');
            $t->boolean('example')->default(false);
            $t->timestamps();
            $t->index(['user_id', 'kind']);
        });
        Schema::create('study_sessions', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->uuid('token');
            $t->date('day');
            $t->string('mode', 32);
            $t->string('topic')->nullable();
            $t->unsignedInteger('seconds');
            $t->boolean('example')->default(false);
            $t->timestamps();
            $t->unique(['user_id', 'token', 'day']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_sessions');
        Schema::dropIfExists('study_items');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['goal', 'focus', 'rest', 'thesis']));
    }
};
