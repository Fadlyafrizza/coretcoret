<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class LeaderboardPlayerResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'nickname' => $this->nickname,
            'avatar' => $this->avatar,
            'avatar_url' => $this->user?->avatar_path === null
                ? null
                : Storage::disk('public')->url($this->user->avatar_path),
            'background_color' => $this->background_color,
            'total_score' => $this->total_score,
            'drawings' => ResultDrawingResource::collection($this->whenLoaded('drawings')),
        ];
    }
}
