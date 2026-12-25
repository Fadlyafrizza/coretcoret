<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class CommentPosted implements ShouldBroadcast, ShouldDispatchAfterCommit
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public function __construct(
        public string $roomCode,
        public int $commentId,
        public int $drawingId,
        public string $nickname,
        public ?string $avatar,
        public ?string $avatarUrl,
        public string $backgroundColor,
        public string $body,
        public string $createdAt,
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
        return 'CommentPosted';
    }

    /**
     * @return array<string, mixed>
     */
    public function broadcastWith(): array
    {
        return [
            'comment_id' => $this->commentId,
            'drawing_id' => $this->drawingId,
            'nickname' => $this->nickname,
            'avatar' => $this->avatar,
            'avatar_url' => $this->avatarUrl,
            'background_color' => $this->backgroundColor,
            'body' => $this->body,
            'created_at' => $this->createdAt,
        ];
    }
}
