<?php

namespace App\Http\Controllers;

use App\Models\Player;
use App\Models\Room;
use App\Services\RoomService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CallController extends Controller
{
    public function mediaSession(string $code, Request $request, RoomService $roomService): JsonResponse
    {
        $player = $this->playerFromRequest($request);
        $room = $roomService->roomState($code, $player);

        $phase = match (true) {
            $room->status === 'waiting' => 'waiting',
            $room->status === 'finished' => 'finished',
            default => $room->activeRound?->phase,
        };

        [$allowed, $reason] = $this->mediaAccess($room, $phase);

        return response()->json([
            'data' => [
                'player' => [
                    'id' => $player->id,
                    'nickname' => $player->nickname,
                    'avatar' => $player->avatar,
                ],
                'room' => [
                    'code' => $room->code,
                    'status' => $room->status,
                    'allow_call_during_drawing' => $room->allow_call_during_drawing,
                ],
                'phase' => $phase,
                'allowed' => $allowed,
                'reason' => $reason,
                'ice_servers' => $this->buildIceServers($player),
            ],
        ]);
    }

    public function iceServers(string $code, Request $request, RoomService $roomService): JsonResponse
    {
        $player = $this->playerFromRequest($request);
        $roomService->roomState($code, $player);

        return response()->json([
            'data' => [
                'ice_servers' => $this->buildIceServers($player),
            ],
        ]);
    }

    /**
     * @return array{0: bool, 1: string|null}
     */
    private function mediaAccess(Room $room, ?string $phase): array
    {
        if (! config('webrtc.enabled', false)) {
            return [false, 'Panggilan kamera dan mikrofon belum diaktifkan pada server.'];
        }

        if ($room->status === 'waiting' || $room->status === 'finished') {
            return [true, null];
        }

        return match ($phase) {
            'drawing' => $room->allow_call_during_drawing
                ? [true, null]
                : [false, 'Kamera & mic dimatikan saat fase menggambar.'],
            'judging' => [true, null],
            default => [false, 'Kamera & mic tersedia sebentar lagi.'],
        };
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function buildIceServers(Player $player): array
    {
        $stunUrls = config('webrtc.stun_urls', []);
        $turnUrls = config('webrtc.turn_urls', []);
        $turnSecret = config('webrtc.turn_secret');
        $turnTtl = (int) config('webrtc.turn_ttl', 3600);

        $servers = [];

        if ($stunUrls !== []) {
            $servers[] = ['urls' => $stunUrls];
        }

        if ($turnUrls !== [] && is_string($turnSecret) && $turnSecret !== '') {
            $expiresAt = now()->timestamp + max(60, $turnTtl);
            $username = $expiresAt.':'.$player->id;
            $credential = base64_encode(hash_hmac('sha1', $username, $turnSecret, true));

            $servers[] = [
                'urls' => $turnUrls,
                'username' => $username,
                'credential' => $credential,
            ];
        }

        return $servers;
    }

    private function playerFromRequest(Request $request): Player
    {
        $player = $request->attributes->get('player');

        abort_unless($player instanceof Player, JsonResponse::HTTP_UNAUTHORIZED, 'Token pemain tidak valid.');

        return $player;
    }
}
