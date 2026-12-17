<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class Round extends Model
{
    protected $fillable = [
        'room_id',
        'theme_id',
        'round_number',
        'phase',
        'drawing_ends_at',
        'drawing_starts_at',
        'current_drawing_id',
        'review_ends_at',
    ];

    protected function casts(): array
    {
        return [
            'room_id' => 'integer',
            'theme_id' => 'integer',
            'round_number' => 'integer',
            'drawing_ends_at' => 'datetime',
            'drawing_starts_at' => 'datetime',
            'current_drawing_id' => 'integer',
            'review_ends_at' => 'datetime',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    protected function judgingEndsAt(): Attribute
    {
        return Attribute::make(
            get: fn (): ?Carbon => $this->review_ends_at,
            set: fn (mixed $value): array => ['review_ends_at' => $value],
        );
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function theme(): BelongsTo
    {
        return $this->belongsTo(Theme::class);
    }

    public function currentDrawing(): BelongsTo
    {
        return $this->belongsTo(Drawing::class, 'current_drawing_id');
    }

    public function drawings(): HasMany
    {
        return $this->hasMany(Drawing::class);
    }
}
