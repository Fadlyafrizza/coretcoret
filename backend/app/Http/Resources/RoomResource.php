<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoomResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'status' => $this->status,
            'max_players' => $this->max_players,
            'total_rounds' => $this->total_rounds,
            'draw_time' => $this->draw_time,
            'judge_time' => $this->review_time,
            'current_round' => $this->current_round,
            'allow_call_during_drawing' => (bool) $this->allow_call_during_drawing,
            'players' => PlayerResource::collection($this->whenLoaded('players')),
            'round' => $this->whenLoaded(
                'activeRound',
                fn () => new RoundStateResource($this->activeRound),
            ),
        ];
    }
}
