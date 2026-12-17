<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ResultDrawingResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'round_number' => $this->round->round_number,
            'theme' => $this->round->theme->title,
            'image_url' => $this->image_url,
            'average_score' => $this->average_score,
            'comments' => CommentResource::collection($this->whenLoaded('comments')),
        ];
    }
}
