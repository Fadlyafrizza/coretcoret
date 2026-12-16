<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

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
            'total_score' => $this->total_score,
            'drawings' => ResultDrawingResource::collection($this->whenLoaded('drawings')),
        ];
    }
}
