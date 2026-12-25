<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Player extends Model
{
    protected $fillable = [
        'room_id',
        'nickname',
        'avatar',
        'background_color',
        'session_token',
        'total_score',
        'is_host',
        'is_connected',
        'joined_at',
    ];

    protected $hidden = [
        'session_token',
    ];

    protected function casts(): array
    {
        return [
            'room_id' => 'integer',
            'user_id' => 'integer',
            'total_score' => 'decimal:2',
            'is_host' => 'boolean',
            'is_connected' => 'boolean',
            'joined_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function drawings(): HasMany
    {
        return $this->hasMany(Drawing::class);
    }

    public function ratings(): HasMany
    {
        return $this->hasMany(Rating::class, 'rater_id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }
}
