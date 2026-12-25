<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class PlayerResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'nickname' => $this->nickname,
            'avatar' => $this->avatar,
            'avatar_url' => $this->whenLoaded('user', fn () => $this->user?->avatar_path === null
                ? null
                : Storage::disk('public')->url($this->user->avatar_path)),
            'background_color' => $this->background_color,
            'total_score' => $this->total_score,
            'is_host' => $this->is_host,
            'is_connected' => $this->is_connected,
            'joined_at' => $this->joined_at?->toIso8601String(),
        ];
    }
}
