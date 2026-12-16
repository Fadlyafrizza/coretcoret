<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drawings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('round_id')->constrained()->cascadeOnDelete();
            $table->foreignId('player_id')->constrained()->cascadeOnDelete();
            $table->string('image_path');
            $table->unsignedTinyInteger('review_order')->nullable();
            $table->decimal('average_score', 4, 2)->default(0);
            $table->unsignedSmallInteger('ratings_count')->default(0);
            $table->timestamps();

            $table->unique(['round_id', 'player_id']);
            $table->index(['round_id', 'review_order']);
        });

        Schema::table('rounds', function (Blueprint $table) {
            $table
                ->foreign('current_drawing_id')
                ->references('id')
                ->on('drawings')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('rounds', function (Blueprint $table) {
            $table->dropForeign(['current_drawing_id']);
        });
        Schema::dropIfExists('drawings');
    }
};
