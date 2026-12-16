<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CurrentDrawingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'image_url' => $this->image_url,
            'owner_player_id' => $this->player_id,
            'owner_nickname' => $this->whenLoaded('player', fn () => $this->player->nickname),
            'review_order' => $this->review_order,
            'ratings_count' => $this->live_ratings_count ?? $this->ratings_count,
        ];
    }
}
