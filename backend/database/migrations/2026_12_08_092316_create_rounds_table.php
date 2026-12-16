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
        Schema::create('rounds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->foreignId('theme_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('round_number');
            $table
                ->enum('phase', ['drawing', 'judging', 'finished'])
                ->default('drawing');
            $table->timestamp('drawing_ends_at')->nullable();
            $table->unsignedBigInteger('current_drawing_id')->nullable();
            $table->timestamp('review_ends_at')->nullable();
            $table->timestamps();

            $table->unique(['room_id', 'round_number']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rounds');
    }
};
