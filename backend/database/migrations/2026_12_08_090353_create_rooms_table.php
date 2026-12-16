<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('code', 6)->unique();
            $table->enum('status', ['waiting', 'playing', 'finished'])->default('waiting');
            $table->unsignedTinyInteger('max_players')->default(8);
            $table->unsignedTinyInteger('total_rounds')->default(1);
            $table->unsignedTinyInteger('draw_time')->default(30);
            $table->unsignedTinyInteger('review_time')->default(30);
            $table->unsignedTinyInteger('current_round')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};
