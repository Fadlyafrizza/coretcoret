<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class RoundStarted implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public string $roomCode,
        public int $roundId,
        public int $roundNumber,
        public int $themeId,
        public string $themeTitle,
        public ?string $themeCategory,
        public string $drawingStartsAt,
        public string $drawingEndsAt,
    ) {}

    /**
     * @return array<int, Channel>
     */
    public function broadcastOn(): array
    {
        // TODO: Replace public channels with token-authorized presence channels before production.
        return [new Channel('room.'.$this->roomCode)];
    }

    public function broadcastAs(): string
    {
        return 'RoundStarted';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'round_id' => $this->roundId,
            'round_number' => $this->roundNumber,
            'theme' => [
                'id' => $this->themeId,
                'title' => $this->themeTitle,
                'category' => $this->themeCategory,
            ],
            'drawing_starts_at' => $this->drawingStartsAt,
            'drawing_ends_at' => $this->drawingEndsAt,
        ];
    }
}
