<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class CommentResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'body' => $this->body,
            'player_nickname' => $this->whenLoaded('player', fn () => $this->player->nickname),
            'player_avatar' => $this->whenLoaded('player', fn () => $this->player->avatar),
            'player_avatar_url' => $this->whenLoaded('player', fn () => $this->player->user?->avatar_path === null
                ? null
                : Storage::disk('public')->url($this->player->user->avatar_path)),
            'player_background_color' => $this->whenLoaded('player', fn () => $this->player->background_color),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
