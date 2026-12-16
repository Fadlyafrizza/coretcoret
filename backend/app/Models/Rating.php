<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Rating extends Model
{
    protected $fillable = [
        'drawing_id',
        'rater_id',
        'score',
    ];

    protected function casts(): array
    {
        return [
            'drawing_id' => 'integer',
            'rater_id' => 'integer',
            'score' => 'integer',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function drawing(): BelongsTo
    {
        return $this->belongsTo(Drawing::class);
    }

    public function rater(): BelongsTo
    {
        return $this->belongsTo(Player::class, 'rater_id');
    }
}
