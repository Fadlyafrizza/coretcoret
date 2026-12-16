<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoomResultsResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'room_code' => $this->code,
            'max_players' => $this->max_players,
            'total_rounds' => $this->total_rounds,
            'draw_time' => $this->draw_time,
            'judge_time' => $this->review_time,
            'leaderboard' => LeaderboardPlayerResource::collection($this->whenLoaded('players')),
        ];
    }
}
