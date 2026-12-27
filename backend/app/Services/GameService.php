<?php

namespace App\Services;

use App\Events\CommentPosted;
use App\Events\DrawingChanged;
use App\Events\DrawingTimerUpdated;
use App\Events\JudgingStarted;
use App\Events\RatingSubmitted;
use App\Events\RoundFinished;
use App\Events\RoundStarted;
use App\Jobs\AdvanceJudgingJob;
use App\Jobs\EndDrawingPhaseJob;
use App\Models\Comment;
use App\Models\Drawing;
use App\Models\Player;
use App\Models\Rating;
use App\Models\Room;
use App\Models\Round;
use App\Models\Theme;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;
use Throwable;

class GameService
{
    private const ROUND_PREPARATION_SECONDS = 3;

    private const DRAWING_COMPLETE_GRACE_SECONDS = 3;

    public function startGame(string $code, Player $player): Round
    {
        return DB::transaction(function () use ($code, $player): Round {
            /** @var Room $room */
            $room = Room::query()
                ->where('code', Str::upper($code))
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensurePlayerBelongsToRoom($room, $player);

            /** @var Player $player */
            $player = $room->players()
                ->whereKey($player->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($room->status === 'finished') {
                throw new ConflictHttpException('Room sudah selesai.');
            }

            if ($room->status !== 'waiting') {
                throw new ConflictHttpException('Game sudah dimulai.');
            }

            abort_unless($player->is_host && $player->is_connected, 403, 'Hanya host yang terhubung yang dapat memulai game.');

            if ($room->players()->where('is_connected', true)->count() < 2) {
                throw new ConflictHttpException('Minimal harus ada 2 pemain yang terhubung untuk memulai game.');
            }

            $unusedThemes = $this->unusedThemes($room);

            if ($unusedThemes->count() < $room->total_rounds) {
                throw new ConflictHttpException('Jumlah tema yang tersedia tidak cukup untuk seluruh ronde.');
            }

            $theme = $unusedThemes->inRandomOrder()->first();

            if (! $theme instanceof Theme) {
                throw new ConflictHttpException('Tema untuk game ini tidak tersedia.');
            }

            return $this->beginRound($room, $theme, 1);
        });
    }

    public function submitDrawing(string $code, Player $player, UploadedFile $image): Drawing
    {
        $pngBytes = $this->convertImageToPng($image);
        $storedPath = null;
        $imageStored = false;

        try {
            return DB::transaction(function () use ($code, $player, $pngBytes, &$storedPath, &$imageStored): Drawing {
                /** @var Room $room */
                $room = Room::query()
                    ->where('code', Str::upper($code))
                    ->lockForUpdate()
                    ->firstOrFail();

                $this->ensurePlayerBelongsToRoom($room, $player);

                /** @var Player $player */
                $player = $room->players()
                    ->whereKey($player->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if (! $player->is_connected) {
                    throw new ConflictHttpException('Pemain yang sudah keluar tidak dapat mengirim gambar.');
                }

                if ($room->status === 'finished') {
                    throw new ConflictHttpException('Room sudah selesai.');
                }

                if ($room->status !== 'playing') {
                    throw new ConflictHttpException('Game belum dimulai.');
                }

                /** @var Round|null $round */
                $round = Round::query()
                    ->where('room_id', $room->id)
                    ->where('round_number', $room->current_round)
                    ->lockForUpdate()
                    ->first();

                if ($round === null || $round->phase !== 'drawing') {
                    throw new ConflictHttpException('Saat ini bukan fase menggambar.');
                }

                if ($round->drawing_starts_at !== null && now()->isBefore($round->drawing_starts_at)) {
                    throw new ConflictHttpException('Waktu menggambar belum dimulai.');
                }

                if ($round->drawing_ends_at === null || now()->greaterThan($round->drawing_ends_at->copy()->addSeconds(5))) {
                    throw new ConflictHttpException('Waktu pengiriman gambar sudah habis.');
                }

                if ($round->drawings()->where('player_id', $player->id)->exists()) {
                    throw new ConflictHttpException('Gambar untuk ronde ini sudah pernah dikirim.');
                }

                $storedPath = sprintf('drawings/%d/%d.png', $round->id, $player->id);
                $disk = Storage::disk('public');

                if (! $disk->put($storedPath, $pngBytes)) {
                    $disk->delete($storedPath);

                    throw new RuntimeException('Gambar gagal disimpan.');
                }

                $imageStored = true;

                $drawing = $round->drawings()->create([
                    'player_id' => $player->id,
                    'image_path' => $storedPath,
                ]);

                $playerCount = $room->players()->count();
                $drawingCount = $round->drawings()->count();
                $shortenedEndsAt = now()->addSeconds(self::DRAWING_COMPLETE_GRACE_SECONDS);

                if (
                    $playerCount > 0
                    && $drawingCount >= $playerCount
                    && $round->drawing_ends_at !== null
                    && $round->drawing_ends_at->greaterThan($shortenedEndsAt)
                ) {
                    $round->update(['drawing_ends_at' => $shortenedEndsAt]);

                    DrawingTimerUpdated::dispatch(
                        $room->code,
                        $round->id,
                        $shortenedEndsAt->toIso8601String(),
                    );

                    EndDrawingPhaseJob::dispatch($round->id)
                        ->delay($shortenedEndsAt)
                        ->afterCommit();
                }

                return $drawing;
            });
        } catch (Throwable $exception) {
            if ($imageStored && $storedPath !== null) {
                Storage::disk('public')->delete($storedPath);
            }

            throw $exception;
        }
    }

    public function submitRating(int $drawingId, Player $authenticatedPlayer, int $score): Rating
    {
        /** @var Drawing $drawingReference */
        $drawingReference = Drawing::query()->findOrFail($drawingId);

        /** @var Round $roundReference */
        $roundReference = Round::query()->findOrFail($drawingReference->round_id);

        return DB::transaction(function () use ($drawingId, $roundReference, $authenticatedPlayer, $score): Rating {
            /** @var Room $room */
            $room = Room::query()
                ->whereKey($roundReference->room_id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

            /** @var Player $rater */
            $rater = $room->players()
                ->whereKey($authenticatedPlayer->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $rater->is_connected) {
                throw new ConflictHttpException('Pemain yang sudah keluar tidak dapat memberi nilai.');
            }

            if ($room->status === 'finished') {
                throw new ConflictHttpException('Room sudah selesai.');
            }

            if ($room->status !== 'playing') {
                throw new ConflictHttpException('Game belum dimulai.');
            }

            /** @var Round $round */
            $round = Round::query()
                ->whereKey($roundReference->id)
                ->where('room_id', $room->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($round->phase !== 'judging' || (int) $round->current_drawing_id !== $drawingId) {
                throw new ConflictHttpException('Gambar ini tidak sedang dinilai.');
            }

            /** @var Drawing $drawing */
            $drawing = $round->drawings()
                ->whereKey($drawingId)
                ->lockForUpdate()
                ->firstOrFail();

            if ((int) $drawing->player_id === (int) $rater->id) {
                abort(403, 'Kamu tidak dapat memberi nilai pada gambarmu sendiri.');
            }

            if ($drawing->ratings()->where('rater_id', $rater->id)->exists()) {
                throw new ConflictHttpException('Kamu sudah memberi nilai untuk gambar ini.');
            }

            $rating = $drawing->ratings()->create([
                'rater_id' => $rater->id,
                'score' => $score,
            ]);

            RatingSubmitted::dispatch(
                $room->code,
                $drawing->id,
                $drawing->ratings()->count(),
            );

            $this->dispatchAdvanceIfReady($room, $round, $drawing);

            return $rating;
        });
    }

    public function submitComment(int $drawingId, Player $authenticatedPlayer, string $body): Comment
    {
        /** @var Drawing $drawingReference */
        $drawingReference = Drawing::query()->findOrFail($drawingId);

        /** @var Round $roundReference */
        $roundReference = Round::query()->findOrFail($drawingReference->round_id);

        return DB::transaction(function () use ($drawingId, $roundReference, $authenticatedPlayer, $body): Comment {
            /** @var Room $room */
            $room = Room::query()
                ->whereKey($roundReference->room_id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

            /** @var Player $commenter */
            $commenter = $room->players()
                ->whereKey($authenticatedPlayer->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! $commenter->is_connected) {
                throw new ConflictHttpException('Pemain yang sudah keluar tidak dapat berkomentar.');
            }

            if ($room->status === 'finished') {
                throw new ConflictHttpException('Room sudah selesai.');
            }

            if ($room->status !== 'playing') {
                throw new ConflictHttpException('Game belum dimulai.');
            }

            /** @var Round $round */
            $round = Round::query()
                ->whereKey($roundReference->id)
                ->where('room_id', $room->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($round->phase !== 'judging' || (int) $round->current_drawing_id !== $drawingId) {
                throw new ConflictHttpException('Komentar hanya dapat dikirim untuk gambar yang sedang dinilai.');
            }

            /** @var Drawing $drawing */
            $drawing = $round->drawings()
                ->whereKey($drawingId)
                ->lockForUpdate()
                ->firstOrFail();

            $comment = $drawing->comments()->create([
                'player_id' => $commenter->id,
                'body' => $body,
            ]);

            $commenter->loadMissing('user');
            $comment->load('player.user');
            $avatarUrl = $commenter->user?->avatar_path === null
                ? null
                : Storage::disk('public')->url($commenter->user->avatar_path);

            CommentPosted::dispatch(
                $room->code,
                $comment->id,
                $drawing->id,
                $commenter->nickname,
                $commenter->avatar,
                $avatarUrl,
                $commenter->background_color,
                $comment->body,
                $comment->created_at?->toIso8601String() ?? now()->toIso8601String(),
            );

            return $comment;
        });
    }

    public function advanceIfAllEligiblePlayersRated(Room $room): void
    {
        DB::transaction(function () use ($room): void {
            /** @var Room|null $lockedRoom */
            $lockedRoom = Room::query()
                ->whereKey($room->id)
                ->lockForUpdate()
                ->first();

            if ($lockedRoom === null || $lockedRoom->status !== 'playing') {
                return;
            }

            /** @var Round|null $round */
            $round = $lockedRoom->rounds()
                ->where('round_number', $lockedRoom->current_round)
                ->lockForUpdate()
                ->first();

            if ($round === null || $round->phase !== 'judging' || $round->current_drawing_id === null) {
                return;
            }

            /** @var Drawing|null $drawing */
            $drawing = $round->drawings()
                ->whereKey($round->current_drawing_id)
                ->lockForUpdate()
                ->first();

            if ($drawing !== null) {
                $this->dispatchAdvanceIfReady($lockedRoom, $round, $drawing);
            }
        });
    }

    public function roomResults(string $code, Player $authenticatedPlayer): Room
    {
        /** @var Room $room */
        $room = Room::query()
            ->where('code', Str::upper($code))
            ->firstOrFail();

        $this->ensurePlayerBelongsToRoom($room, $authenticatedPlayer);

        if (
            $room->status !== 'finished'
            || $room->rounds()->where('phase', '!=', 'finished')->exists()
            || $room->rounds()->where('phase', 'finished')->count() < $room->total_rounds
        ) {
            throw new ConflictHttpException('Hasil hanya tersedia setelah semua ronde selesai.');
        }

        $room->load([
            'players' => fn (HasMany $players) => $players
                ->orderByDesc('total_score')
                ->orderBy('nickname')
                ->orderBy('id')
                ->with([
                    'user',
                    'drawings' => fn (HasMany $drawings) => $drawings
                        ->orderBy('round_id')
                        ->orderBy('id')
                        ->with([
                            'round.theme',
                            'comments' => fn (HasMany $comments) => $comments
                                ->orderBy('created_at')
                                ->orderBy('id')
                                ->with('player.user'),
                        ]),
                ]),
        ]);

        return $room;
    }

    public function endDrawingPhase(int $roundId): void
    {
        /** @var Round|null $roundReference */
        $roundReference = Round::query()->find($roundId);

        if ($roundReference === null) {
            return;
        }

        DB::transaction(function () use ($roundId, $roundReference): void {
            /** @var Room|null $room */
            $room = Room::query()
                ->whereKey($roundReference->room_id)
                ->lockForUpdate()
                ->first();

            /** @var Round|null $round */
            $round = Round::query()
                ->whereKey($roundId)
                ->lockForUpdate()
                ->first();

            if ($room === null || $round === null || $room->status !== 'playing' || $round->phase !== 'drawing') {
                return;
            }

            /** @var EloquentCollection<int, Drawing> $drawings */
            $drawings = $round->drawings()
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->shuffle()
                ->values();

            if ($drawings->isEmpty()) {
                $this->finishRound($room, $round);

                return;
            }

            foreach ($drawings as $index => $drawing) {
                $drawing->update(['review_order' => $index + 1]);
            }

            $firstDrawing = $drawings->first();
            $firstDrawing->load('player');
            $judgingEndsAt = now()->addSeconds($room->review_time);

            $round->update([
                'phase' => 'judging',
                'current_drawing_id' => $firstDrawing->id,
                'review_ends_at' => $judgingEndsAt,
            ]);

            JudgingStarted::dispatch(
                $room->code,
                $round->id,
                $firstDrawing->id,
                $judgingEndsAt->toIso8601String(),
            );

            $this->broadcastDrawingChanged($room, $firstDrawing, $judgingEndsAt);

            $this->scheduleAdvanceJudging($room, $round, $firstDrawing, $judgingEndsAt);
        });
    }

    public function advanceJudging(int $roundId, int $drawingId): void
    {
        /** @var Round|null $roundReference */
        $roundReference = Round::query()->find($roundId);

        if ($roundReference === null) {
            return;
        }

        DB::transaction(function () use ($roundId, $drawingId, $roundReference): void {
            /** @var Room|null $room */
            $room = Room::query()
                ->whereKey($roundReference->room_id)
                ->lockForUpdate()
                ->first();

            /** @var Round|null $round */
            $round = Round::query()
                ->whereKey($roundId)
                ->lockForUpdate()
                ->first();

            if (
                $room === null
                || $round === null
                || $room->status !== 'playing'
                || $round->phase !== 'judging'
                || (int) $round->current_drawing_id !== $drawingId
            ) {
                return;
            }

            /** @var Drawing|null $drawing */
            $drawing = $round->drawings()
                ->whereKey($drawingId)
                ->lockForUpdate()
                ->first();

            if ($drawing === null) {
                return;
            }

            $ratings = $drawing->ratings();
            $drawing->update([
                'ratings_count' => $ratings->count(),
                'average_score' => round((float) ($drawing->ratings()->avg('score') ?? 0), 2),
            ]);

            /** @var Drawing|null $nextDrawing */
            $nextDrawing = $round->drawings()
                ->where('review_order', '>', $drawing->review_order)
                ->orderBy('review_order')
                ->orderBy('id')
                ->lockForUpdate()
                ->first();

            if ($nextDrawing !== null) {
                $nextDrawing->load('player');
                $judgingEndsAt = now()->addSeconds($room->review_time);

                $round->update([
                    'current_drawing_id' => $nextDrawing->id,
                    'review_ends_at' => $judgingEndsAt,
                ]);

                $this->broadcastDrawingChanged($room, $nextDrawing, $judgingEndsAt);

                $this->scheduleAdvanceJudging($room, $round, $nextDrawing, $judgingEndsAt);

                return;
            }

            $this->finishRound($room, $round);
        });
    }

    private function scheduleAdvanceJudging(Room $room, Round $round, Drawing $drawing, Carbon $judgingEndsAt): void
    {
        $job = AdvanceJudgingJob::dispatch($round->id, $drawing->id);

        if ($this->allEligiblePlayersRated($room, $drawing)) {
            $job->afterCommit();

            return;
        }

        $job->delay($judgingEndsAt)->afterCommit();
    }

    private function dispatchAdvanceIfReady(Room $room, Round $round, Drawing $drawing): void
    {
        if ($this->allEligiblePlayersRated($room, $drawing)) {
            AdvanceJudgingJob::dispatch($round->id, $drawing->id)->afterCommit();
        }
    }

    private function allEligiblePlayersRated(Room $room, Drawing $drawing): bool
    {
        $eligiblePlayerIds = $room->players()
            ->where('is_connected', true)
            ->where('id', '!=', $drawing->player_id)
            ->pluck('id');

        if ($eligiblePlayerIds->isEmpty()) {
            return true;
        }

        return $drawing->ratings()
            ->whereIn('rater_id', $eligiblePlayerIds)
            ->count() === $eligiblePlayerIds->count();
    }

    private function beginRound(Room $room, Theme $theme, int $roundNumber): Round
    {
        $drawingStartsAt = now()->addSeconds(self::ROUND_PREPARATION_SECONDS);
        $drawingEndsAt = $drawingStartsAt->copy()->addSeconds($room->draw_time);

        $round = $room->rounds()->create([
            'theme_id' => $theme->id,
            'round_number' => $roundNumber,
            'phase' => 'drawing',
            'drawing_starts_at' => $drawingStartsAt,
            'drawing_ends_at' => $drawingEndsAt,
            'current_drawing_id' => null,
            'review_ends_at' => null,
        ]);

        $room->update([
            'status' => 'playing',
            'current_round' => $roundNumber,
        ]);

        RoundStarted::dispatch(
            $room->code,
            $round->id,
            $roundNumber,
            $theme->id,
            $theme->title,
            $theme->category,
            $drawingStartsAt->toIso8601String(),
            $drawingEndsAt->toIso8601String(),
        );

        EndDrawingPhaseJob::dispatch($round->id)
            ->delay($drawingEndsAt->copy()->addSeconds(5))
            ->afterCommit();

        return $round->load('theme');
    }

    private function finishRound(Room $room, Round $round): void
    {
        foreach ($round->drawings()->orderBy('id')->get() as $drawing) {
            $room->players()
                ->whereKey($drawing->player_id)
                ->increment('total_score', $drawing->average_score);
        }

        $round->update([
            'phase' => 'finished',
            'current_drawing_id' => null,
            'review_ends_at' => null,
        ]);

        RoundFinished::dispatch(
            $room->code,
            $round->round_number,
            $this->leaderboard($room),
        );

        if ($round->round_number >= $room->total_rounds) {
            $room->update(['status' => 'finished']);

            return;
        }

        $theme = $this->unusedThemes($room)->inRandomOrder()->first();

        if (! $theme instanceof Theme) {
            $room->update(['status' => 'finished']);

            return;
        }

        $this->beginRound($room, $theme, $round->round_number + 1);
    }

    private function broadcastDrawingChanged(Room $room, Drawing $drawing, Carbon $judgingEndsAt): void
    {
        DrawingChanged::dispatch(
            $room->code,
            $drawing->id,
            $drawing->image_url,
            $drawing->player->nickname,
            $judgingEndsAt->toIso8601String(),
        );
    }

    /**
     * @return array<int, array{player_id: int, nickname: string, total_score: string}>
     */
    private function leaderboard(Room $room): array
    {
        return $room->players()
            ->orderByDesc('total_score')
            ->orderBy('nickname')
            ->orderBy('id')
            ->get(['id', 'nickname', 'total_score'])
            ->map(fn (Player $player): array => [
                'player_id' => $player->id,
                'nickname' => $player->nickname,
                'total_score' => $player->total_score,
            ])
            ->all();
    }

    private function unusedThemes(Room $room): Builder
    {
        return Theme::query()->whereDoesntHave(
            'rounds',
            fn (Builder $query) => $query->where('room_id', $room->id),
        );
    }

    private function ensurePlayerBelongsToRoom(Room $room, Player $player): void
    {
        abort_unless(
            (int) $room->id === (int) $player->room_id,
            404,
            'Room tidak ditemukan.',
        );
    }

    private function convertImageToPng(UploadedFile $uploadedImage): string
    {
        $image = @imagecreatefromstring($uploadedImage->getContent());

        if (! $image instanceof \GdImage) {
            throw ValidationException::withMessages([
                'image' => ['Gambar tidak dapat diproses.'],
            ]);
        }

        imagealphablending($image, false);
        imagesavealpha($image, true);

        $bufferLevel = ob_get_level();
        ob_start();

        try {
            if (! imagepng($image)) {
                throw new RuntimeException('Gambar gagal dikonversi ke PNG.');
            }

            $pngBytes = ob_get_contents();

            if (! is_string($pngBytes)) {
                throw new RuntimeException('Gambar gagal dikonversi ke PNG.');
            }
        } finally {
            while (ob_get_level() > $bufferLevel) {
                ob_end_clean();
            }

            imagedestroy($image);
        }

        return $pngBytes;
    }
}
