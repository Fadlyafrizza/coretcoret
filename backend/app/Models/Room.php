<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Room extends Model
{
    protected $fillable = [
        'code',
        'status',
        'max_players',
        'total_rounds',
        'draw_time',
        'review_time',
        'current_round',
    ];

    protected function casts(): array
    {
        return [
            'max_players' => 'integer',
            'total_rounds' => 'integer',
            'draw_time' => 'integer',
            'review_time' => 'integer',
            'current_round' => 'integer',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function players(): HasMany
    {
        return $this->hasMany(Player::class);
    }

    public function rounds(): HasMany
    {
        return $this->hasMany(Round::class);
    }
}
