<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('study_pdf_parts', function (Blueprint $table) {
            $table->foreignId('study_item_id')->constrained('study_items')->cascadeOnDelete();
            $table->unsignedSmallInteger('part');
            $table->binary('content');
            $table->primary(['study_item_id', 'part']);
        });
        Schema::create('study_workspace', function (Blueprint $table) {
            $table->foreignId('user_id')->primary()->constrained('users')->cascadeOnDelete();
            $table->json('timer')->nullable();
            $table->json('draft')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('study_workspace');
        Schema::dropIfExists('study_pdf_parts');
    }
};
