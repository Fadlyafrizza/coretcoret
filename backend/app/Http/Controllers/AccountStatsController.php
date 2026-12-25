<?php

namespace App\Http\Controllers;

use App\Models\Drawing;
use App\Models\Player;
use App\Models\Room;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountStatsController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        $user = $this->accountUser($request);
        $rooms = Room::query()
            ->where('status', 'finished')
            ->whereHas('players', fn (Builder $query) => $query->where('user_id', $user->getKey()))
            ->with(['players:id,room_id,user_id,total_score'])
            ->get(['id']);

        $accountPlayers = $rooms
            ->flatMap(fn (Room $room) => $room->players->where('user_id', $user->getKey()))
            ->values();

        $gamesWon = $rooms->filter(function (Room $room) use ($user): bool {
            $accountPlayer = $room->players->firstWhere('user_id', $user->getKey());

            if (! $accountPlayer instanceof Player) {
                return false;
            }

            $highestScore = $room->players->max(fn (Player $player): float => (float) $player->total_score);

            return (float) $accountPlayer->total_score === $highestScore;
        })->count();

        $roomsCreated = Room::query()
            ->whereHas('players', fn (Builder $query) => $query
                ->where('user_id', $user->getKey())
                ->whereColumn('players.id', 'rooms.creator_player_id'))
            ->count();

        return response()->json([
            'data' => [
                'rooms_created' => $roomsCreated,
                'games_played' => $rooms->count(),
                'games_won' => $gamesWon,
                'total_score' => round($accountPlayers->sum(fn (Player $player): float => (float) $player->total_score), 2),
                'drawings_submitted' => Drawing::query()->whereIn('player_id', $accountPlayers->pluck('id'))->count(),
            ],
        ]);
    }

    public function history(Request $request): JsonResponse
    {
        $user = $this->accountUser($request);
        $validated = $request->validate([
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $rooms = Room::query()
            ->where('status', 'finished')
            ->whereHas('players', fn (Builder $query) => $query->where('user_id', $user->getKey()))
            ->with(['players:id,room_id,user_id,total_score'])
            ->withCount('rounds')
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->paginate($validated['per_page'] ?? 20);

        $history = $rooms->getCollection()->map(function (Room $room) use ($user): array {
            $accountPlayer = $room->players->firstWhere('user_id', $user->getKey());
            $accountScore = (float) $accountPlayer->total_score;
            $place = $room->players
                ->filter(fn (Player $player): bool => (float) $player->total_score > $accountScore)
                ->count() + 1;

            return [
                'room_code' => $room->code,
                'played_at' => $room->updated_at?->toIso8601String(),
                'rounds_played' => $room->rounds_count,
                'score' => $accountScore,
                'place' => $place,
            ];
        });

        return response()->json([
            'data' => $history,
            'meta' => [
                'current_page' => $rooms->currentPage(),
                'last_page' => $rooms->lastPage(),
                'per_page' => $rooms->perPage(),
                'total' => $rooms->total(),
            ],
            'links' => [
                'first' => $rooms->url(1),
                'last' => $rooms->url($rooms->lastPage()),
                'prev' => $rooms->previousPageUrl(),
                'next' => $rooms->nextPageUrl(),
            ],
        ]);
    }

    private function accountUser(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, JsonResponse::HTTP_UNAUTHORIZED);

        return $user;
    }
}
