<?php

namespace App\Http\Controllers;

use App\Http\Requests\SubmitCommentRequest;
use App\Http\Requests\SubmitDrawingRequest;
use App\Http\Requests\SubmitRatingRequest;
use App\Http\Resources\CommentResource;
use App\Http\Resources\DrawingResource;
use App\Http\Resources\RatingResource;
use App\Http\Resources\RoundStateResource;
use App\Models\Player;
use App\Services\GameService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;

class GameController extends Controller
{
    public function start(Request $request, string $code, GameService $gameService): RoundStateResource
    {
        $round = $gameService->startGame($code, $this->playerFromRequest($request));

        return new RoundStateResource($round);
    }

    public function submitDrawing(
        SubmitDrawingRequest $request,
        string $code,
        GameService $gameService,
    ): JsonResponse {
        $image = $request->file('image');

        abort_unless($image instanceof UploadedFile, JsonResponse::HTTP_UNPROCESSABLE_ENTITY, 'Gambar wajib dikirim.');

        $drawing = $gameService->submitDrawing(
            $code,
            $this->playerFromRequest($request),
            $image,
        );

        return DrawingResource::make($drawing)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function submitRating(
        SubmitRatingRequest $request,
        int $drawing,
        GameService $gameService,
    ): JsonResponse {
        $rating = $gameService->submitRating(
            $drawing,
            $this->playerFromRequest($request),
            $request->integer('score'),
        );

        return RatingResource::make($rating)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    public function postComment(
        SubmitCommentRequest $request,
        int $drawing,
        GameService $gameService,
    ): JsonResponse {
        $comment = $gameService->submitComment(
            $drawing,
            $this->playerFromRequest($request),
            $request->string('body')->toString(),
        );

        return CommentResource::make($comment)
            ->response()
            ->setStatusCode(JsonResponse::HTTP_CREATED);
    }

    private function playerFromRequest(Request $request): Player
    {
        $player = $request->attributes->get('player');

        abort_unless($player instanceof Player, JsonResponse::HTTP_UNAUTHORIZED, 'Token pemain tidak valid.');

        return $player;
    }
}
