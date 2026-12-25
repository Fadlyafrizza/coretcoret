<?php

namespace App\Services;

use App\Events\PlayerProfileUpdated;
use App\Models\Player;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class AccountPlayerLinker
{
    public function linkActivePlayer(User $user, string $sessionToken): bool
    {
        $linked = DB::transaction(function () use ($user, $sessionToken): bool {
            $player = Player::query()
                ->where('session_token', $sessionToken)
                ->where('is_connected', true)
                ->whereHas('room', fn ($query) => $query->whereIn('status', ['waiting', 'playing']))
                ->lockForUpdate()
                ->first();

            if ($player === null) {
                return false;
            }

            if ($player->user_id === $user->getKey()) {
                return true;
            }

            if ($player->user_id !== null) {
                return false;
            }

            $accountAlreadyInRoom = Player::query()
                ->where('room_id', $player->room_id)
                ->where('user_id', $user->getKey())
                ->where('id', '<>', $player->getKey())
                ->exists();

            if ($accountAlreadyInRoom) {
                return false;
            }

            $player->user()->associate($user);
            $player->save();

            return true;
        });

        if ($linked) {
            $roomCode = Player::query()
                ->with('room:id,code')
                ->where('session_token', $sessionToken)
                ->first()?->room?->code;

            if (is_string($roomCode)) {
                PlayerProfileUpdated::dispatch($roomCode);
            }
        }

        return $linked;
    }
}
