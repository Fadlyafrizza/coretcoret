<?php

namespace App\Services;

use App\Events\PlayerJoined;
use App\Events\PlayerLeft;
use App\Events\PlayerProfileUpdated;
use App\Events\RoomSettingsUpdated;
use App\Models\Player;
use App\Models\Room;
use App\Support\PlayerBackgroundColor;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

class RoomService
{
    public function __construct(private GameService $gameService) {}

    /**
     * @param  array{nickname: string, avatar?: string|null, background_color?: string, max_players?: int|string, draw_time?: int|string, judge_time?: int|string, total_rounds?: int|string, allow_call_during_drawing?: bool}  $data
     * @return array{room: Room, player: Player}
     */
    public function createRoom(array $data): array
    {
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $code = $this->generateRoomCode();

            try {
                return DB::transaction(function () use ($data, $code): array {
                    $room = Room::query()->create([
                        'code' => $code,
                        'status' => 'waiting',
                        'max_players' => $data['max_players'] ?? 8,
                        'total_rounds' => $data['total_rounds'] ?? 1,
                        'draw_time' => $data['draw_time'] ?? 30,
                        'review_time' => $data['judge_time'] ?? 30,
                        'current_round' => 0,
                        'allow_call_during_drawing' => filter_var($data['allow_call_during_drawing'] ?? false, FILTER_VALIDATE_BOOLEAN),
                    ]);

                    $player = $room->players()->create([
                        'nickname' => $data['nickname'],
                        'avatar' => $data['avatar'] ?? null,
                        'background_color' => $data['background_color'] ?? PlayerBackgroundColor::DEFAULT_COLOR,
                        'session_token' => (string) Str::uuid(),
                        'total_score' => 0,
                        'is_host' => true,
                        'is_connected' => true,
                    ]);

                    $room->update(['creator_player_id' => $player->id]);

                    return [
                        'room' => $room,
                        'player' => $player,
                    ];
                });
            } catch (QueryException $exception) {
                if (! in_array((string) $exception->getCode(), ['23000', '23505'], true) || $attempt === 4) {
                    throw $exception;
                }
            }
        }

        throw new RuntimeException('Kode room gagal dibuat.');
    }

    /**
     * @param  array{nickname: string, avatar?: string|null, background_color?: string}  $data
     * @return array{room: Room, player: Player}
     */
    public function joinRoom(string $code, array $data): array
    {
        return DB::transaction(function () use ($code, $data): array {
            /** @var Room $room */
            $room = Room::query()
                ->where('code', Str::upper($code))
                ->lockForUpdate()
                ->firstOrFail();

            if ($room->status !== 'waiting') {
                throw new ConflictHttpException('Room tidak sedang menunggu pemain.');
            }

            if ($room->players()->where('nickname', $data['nickname'])->exists()) {
                throw new ConflictHttpException('Nickname sudah digunakan di room ini.');
            }

            if ($room->players()->count() >= $room->max_players) {
                throw new ConflictHttpException('Room sudah penuh.');
            }

            $player = $room->players()->create([
                'nickname' => $data['nickname'],
                'avatar' => $data['avatar'] ?? null,
                'background_color' => $data['background_color'] ?? PlayerBackgroundColor::DEFAULT_COLOR,
                'session_token' => (string) Str::uuid(),
                'total_score' => 0,
                'is_host' => false,
                'is_connected' => true,
            ]);

            PlayerJoined::dispatch(
                $room->code,
                $player->id,
                $player->nickname,
                $player->avatar,
            );

            return [
                'room' => $room,
                'player' => $player,
            ];
        });
    }

    public function updatePlayerProfile(string $code, Player $authenticatedPlayer, string $backgroundColor): Player
    {
        /** @var Room $room */
        $room = Room::query()->where('code', Str::upper($code))->firstOrFail();
        $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

        /** @var Player $player */
        $player = $room->players()->whereKey($authenticatedPlayer->id)->firstOrFail();
        $player->update(['background_color' => strtoupper($backgroundColor)]);

        PlayerProfileUpdated::dispatch($room->code);

        return $player;
    }

    /**
     * @param  array{allow_call_during_drawing: bool|int|string}  $data
     */
    public function updateSettings(string $code, Player $authenticatedPlayer, array $data): Room
    {
        return DB::transaction(function () use ($code, $authenticatedPlayer, $data): Room {
            /** @var Room $room */
            $room = Room::query()
                ->where('code', Str::upper($code))
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

            $player = $room->players()
                ->whereKey($authenticatedPlayer->id)
                ->firstOrFail();

            if (! $player->is_host || ! $player->is_connected) {
                throw new ConflictHttpException('Hanya host yang bisa mengubah pengaturan room.');
            }

            if ($room->status !== 'waiting') {
                throw new ConflictHttpException('Pengaturan hanya bisa diubah di lobby.');
            }

            $allow = filter_var($data['allow_call_during_drawing'], FILTER_VALIDATE_BOOLEAN);

            $room->update(['allow_call_during_drawing' => $allow]);

            RoomSettingsUpdated::dispatch($room->code, $allow);

            return $room;
        });
    }

    public function roomState(string $code, Player $player): Room
    {
        /** @var Room $room */
        $room = Room::query()
            ->where('code', Str::upper($code))
            ->firstOrFail();

        $this->ensurePlayerBelongsToRoom($room, $player);

        $room->load([
            'players' => fn (HasMany $query) => $query
                ->with('user')
                ->orderBy('joined_at')
                ->orderBy('id'),
        ]);

        $activeRound = $room->current_round > 0
            ? $room->rounds()
                ->where('round_number', $room->current_round)
                ->with(['theme', 'currentDrawing.player'])
                ->withCount('drawings')
                ->first()
            : null;

        if ($activeRound?->currentDrawing !== null) {
            $activeRound->currentDrawing->loadCount(['ratings as live_ratings_count']);
        }

        $room->setRelation('activeRound', $activeRound);

        return $room;
    }

    public function leaveRoom(string $code, Player $authenticatedPlayer): Room
    {
        return DB::transaction(function () use ($code, $authenticatedPlayer): Room {
            /** @var Room $room */
            $room = Room::query()
                ->where('code', Str::upper($code))
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

            if ($room->status === 'finished') {
                throw new ConflictHttpException('Room sudah selesai.');
            }

            $player = $room->players()
                ->whereKey($authenticatedPlayer->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $player->is_connected) {
                return $room;
            }

            $wasHost = $player->is_host;
            $player->update([
                'is_connected' => false,
                'is_host' => false,
            ]);

            $hostPlayer = null;

            if ($wasHost) {
                $hostPlayer = $room->players()
                    ->where('is_connected', true)
                    ->orderBy('joined_at')
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->first();

                if ($hostPlayer !== null) {
                    $hostPlayer->update(['is_host' => true]);
                }
            }

            if (! $room->players()->where('is_connected', true)->exists()) {
                $room->update(['status' => 'finished']);
            }

            $this->gameService->advanceIfAllEligiblePlayersRated($room);

            PlayerLeft::dispatch(
                $room->code,
                $player->id,
                $player->nickname,
                $hostPlayer?->id ?? $room->players()->where('is_host', true)->value('id'),
            );

            return $room;
        });
    }

    public function reconnectRoom(string $code, Player $authenticatedPlayer): Room
    {
        return DB::transaction(function () use ($code, $authenticatedPlayer): Room {
            /** @var Room $room */
            $room = Room::query()
                ->where('code', Str::upper($code))
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

            if ($room->status === 'finished') {
                throw new ConflictHttpException('Room sudah selesai.');
            }

            /** @var Player $player */
            $player = $room->players()
                ->whereKey($authenticatedPlayer->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $player->is_connected) {
                $player->update(['is_connected' => true]);

                PlayerJoined::dispatch(
                    $room->code,
                    $player->id,
                    $player->nickname,
                    $player->avatar,
                );

                $this->gameService->advanceIfAllEligiblePlayersRated($room);
            }

            return $room;
        });
    }

    private function ensurePlayerBelongsToRoom(Room $room, Player $player): void
    {
        abort_unless(
            (int) $room->id === (int) $player->room_id,
            404,
            'Room tidak ditemukan.',
        );
    }

    private function generateRoomCode(): string
    {
        $characters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $code = '';

        for ($index = 0; $index < 6; $index++) {
            $code .= $characters[random_int(0, strlen($characters) - 1)];
        }

        return $code;
    }
}
