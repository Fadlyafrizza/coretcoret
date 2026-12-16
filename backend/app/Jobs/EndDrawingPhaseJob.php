<?php

namespace App\Jobs;

use App\Services\GameService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class EndDrawingPhaseJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public int $timeout = 30;

    public function __construct(public int $roundId) {}

    public function handle(GameService $gameService): void
    {
        $gameService->endDrawingPhase($this->roundId);
    }
}
