<?php

namespace App\Http\Controllers;

use App\Http\Requests\CreateRoomRequest;
use App\Http\Requests\JoinRoomRequest;
use App\Http\Resources\RoomResource;
use App\Http\Resources\RoomResultsResource;
use App\Http\Resources\RoomSessionResource;
use App\Models\Player;
use App\Services\GameService;
use App\Services\RoomService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoomController extends Controller
{
    public function store(CreateRoomRequest $request, RoomService $roomService): JsonResponse
    {
        $session = $roomService->createRoom($request->validated());

        return RoomSessionResource::make([
            ...$session,
            'session_token' => $session['player']->session_token,
        ])->response()->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function join(JoinRoomRequest $request, string $code, RoomService $roomService): JsonResponse
    {
        $session = $roomService->joinRoom($code, $request->validated());

        return RoomSessionResource::make([
            ...$session,
            'session_token' => $session['player']->session_token,
        ])->response()->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function show(string $code, Request $request, RoomService $roomService): RoomResource
    {
        return new RoomResource($roomService->roomState($code, $this->playerFromRequest($request)));
    }

    public function leave(string $code, Request $request, RoomService $roomService): RoomResource
    {
        $player = $this->playerFromRequest($request);
        $roomService->leaveRoom($code, $player);

        return new RoomResource($roomService->roomState($code, $player));
    }

    public function reconnect(string $code, Request $request, RoomService $roomService): RoomResource
    {
        $player = $this->playerFromRequest($request);
        $roomService->reconnectRoom($code, $player);

        return new RoomResource($roomService->roomState($code, $player));
    }

    public function results(string $code, Request $request, GameService $gameService): RoomResultsResource
    {
        return new RoomResultsResource(
            $gameService->roomResults($code, $this->playerFromRequest($request)),
        );
    }

    private function playerFromRequest(Request $request): Player
    {
        $player = $request->attributes->get('player');

        abort_unless($player instanceof Player, JsonResponse::HTTP_UNAUTHORIZED, 'Token pemain tidak valid.');

        return $player;
    }
}
