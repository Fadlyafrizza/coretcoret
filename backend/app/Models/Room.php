<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Room extends Model
{
    protected $fillable = [
        'code',
        'creator_player_id',
        'status',
        'max_players',
        'total_rounds',
        'draw_time',
        'review_time',
        'current_round',
        'allow_call_during_drawing',
    ];

    protected function casts(): array
    {
        return [
            'max_players' => 'integer',
            'total_rounds' => 'integer',
            'draw_time' => 'integer',
            'review_time' => 'integer',
            'current_round' => 'integer',
            'allow_call_during_drawing' => 'boolean',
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
