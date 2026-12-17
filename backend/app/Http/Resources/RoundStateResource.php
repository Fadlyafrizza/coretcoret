<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RoundStateResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'round_number' => $this->round_number,
            'phase' => $this->phase,
            'theme' => new ThemeResource($this->whenLoaded('theme')),
            'drawing_starts_at' => $this->drawing_starts_at?->toIso8601String(),
            'drawing_ends_at' => $this->drawing_ends_at?->toIso8601String(),
            'judging_ends_at' => $this->judging_ends_at?->toIso8601String(),
            'drawings_count' => $this->drawings_count ?? $this->drawings()->count(),
            'current_drawing' => new CurrentDrawingResource($this->whenLoaded('currentDrawing')),
        ];
    }
}
