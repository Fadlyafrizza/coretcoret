<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoomSessionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'room' => new RoomResource($this->resource['room']),
            'player' => new PlayerResource($this->resource['player']),
            'session_token' => $this->resource['session_token'],
        ];
    }
}
