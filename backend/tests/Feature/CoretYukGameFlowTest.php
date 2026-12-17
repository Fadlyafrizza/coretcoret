<?php

use App\Events\CommentPosted;
use App\Events\DrawingChanged;
use App\Events\JudgingStarted;
use App\Events\PlayerJoined;
use App\Events\RatingSubmitted;
use App\Events\RoundFinished;
use App\Events\RoundStarted;
use App\Jobs\AdvanceJudgingJob;
use App\Jobs\EndDrawingPhaseJob;
use App\Models\Round;
use App\Models\Theme;
use App\Services\GameService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

pest()->use(DatabaseMigrations::class);

it('creates a room, plays a round, and returns the completed leaderboard', function () {
    Queue::fake();
    Storage::fake('public');
    Theme::query()->create(['title' => 'Rumah di atas awan', 'category' => 'Fantasi']);
    Event::fake([
        CommentPosted::class,
        DrawingChanged::class,
        JudgingStarted::class,
        PlayerJoined::class,

        RatingSubmitted::class,
        RoundFinished::class,
        RoundStarted::class,
    ]);

    $createdRoom = $this->postJson('/api/rooms', [
        'nickname' => 'Host',
        'draw_time' => 60,
        'judge_time' => 60,
        'total_rounds' => 1,
    ]);

    $createdRoom->assertCreated();
    $roomCode = $createdRoom->json('data.room.code');
    $hostToken = $createdRoom->json('data.session_token');
    $hostPlayerId = $createdRoom->json('data.player.id');

    expect($roomCode)->toMatch('/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/');
    expect($hostToken)->not->toBeEmpty();

    $firstJoin = $this->postJson("/api/rooms/{$roomCode}/join", [
        'nickname' => 'Pemain Dua',
        'avatar' => '🦊',
    ]);
    $secondJoin = $this->postJson("/api/rooms/{$roomCode}/join", ['nickname' => 'Pemain Tiga']);

    $firstJoin->assertCreated();
    $secondJoin->assertCreated();
    $firstPlayerToken = $firstJoin->json('data.session_token');
    $secondPlayerToken = $secondJoin->json('data.session_token');

    $startResponse = $this->withHeader('X-Player-Token', $hostToken)
        ->postJson("/api/rooms/{$roomCode}/start");

    $startResponse->assertCreated()
        ->assertJsonPath('data.phase', 'drawing')
        ->assertJsonPath('data.theme.title', 'Rumah di atas awan')
        ->assertJsonStructure(['data' => ['drawing_starts_at', 'drawing_ends_at']]);

    $round = Round::query()->findOrFail($startResponse->json('data.id'));
    expect((int) $round->drawing_starts_at->diffInSeconds($round->drawing_ends_at))->toBe(60);

    $roundId = $startResponse->json('data.id');
    $drawingStartsAt = Carbon::parse($startResponse->json('data.drawing_starts_at'));

    $this->withHeader('X-Player-Token', $hostToken)
        ->post("/api/rooms/{$roomCode}/drawings", [
            'image' => UploadedFile::fake()->image('early.png'),
        ])
        ->assertConflict();

    $this->assertDatabaseCount('drawings', 0);
    $this->travelTo($drawingStartsAt);

    $this->withHeader('X-Player-Token', $hostToken)
        ->getJson("/api/rooms/{$roomCode}")
        ->assertOk()
        ->assertJsonPath('data.round.phase', 'drawing')
        ->assertJsonCount(3, 'data.players');

    $drawingResponse = $this->withHeader('X-Player-Token', $hostToken)
        ->post("/api/rooms/{$roomCode}/drawings", [
            'image' => UploadedFile::fake()->image('coretan.png'),
        ]);

    $drawingResponse->assertCreated();
    $drawingId = $drawingResponse->json('data.id');

    Storage::disk('public')->assertExists("drawings/{$roundId}/{$hostPlayerId}.png");
    $this->assertDatabaseHas('drawings', [
        'id' => $drawingId,
        'round_id' => $roundId,
        'player_id' => $hostPlayerId,
        'image_path' => "drawings/{$roundId}/{$hostPlayerId}.png",
    ]);

    $this->withHeader('X-Player-Token', $hostToken)
        ->getJson("/api/drawings/{$drawingId}/download")
        ->assertConflict();

    app(GameService::class)->endDrawingPhase($roundId);

    $this->assertDatabaseHas('rounds', [
        'id' => $roundId,
        'phase' => 'judging',
        'current_drawing_id' => $drawingId,
    ]);

    $this->withHeader('X-Player-Token', $hostToken)
        ->postJson("/api/drawings/{$drawingId}/ratings", ['score' => 10])
        ->assertForbidden();

    $commentResponse = $this->withHeader('X-Player-Token', $firstPlayerToken)
        ->postJson("/api/drawings/{$drawingId}/comments", ['body' => 'Ide yang kreatif!']);

    $commentResponse->assertCreated()
        ->assertJsonPath('data.body', 'Ide yang kreatif!')
        ->assertJsonPath('data.player_avatar', '🦊');

    $this->withHeader('X-Player-Token', $firstPlayerToken)
        ->postJson("/api/drawings/{$drawingId}/comments", ['body' => 'Komentar kedua'])
        ->assertTooManyRequests();

    $firstRating = $this->withHeader('X-Player-Token', $firstPlayerToken)
        ->postJson("/api/drawings/{$drawingId}/ratings", ['score' => 8]);

    $firstRating->assertCreated()
        ->assertJsonPath('data.score', 8);

    $this->withHeader('X-Player-Token', $firstPlayerToken)
        ->postJson("/api/drawings/{$drawingId}/ratings", ['score' => 7])
        ->assertConflict();

    $this->assertDatabaseCount('ratings', 1);

    $this->withHeader('X-Player-Token', $secondPlayerToken)
        ->postJson("/api/drawings/{$drawingId}/ratings", ['score' => 10])
        ->assertCreated();

    app(GameService::class)->advanceJudging($roundId, $drawingId);

    $this->assertDatabaseHas('drawings', [
        'id' => $drawingId,
        'average_score' => 9,
        'ratings_count' => 2,
    ]);
    $this->assertDatabaseHas('players', [
        'nickname' => 'Host',
        'total_score' => 9,
    ]);
    $this->assertDatabaseHas('rooms', ['code' => $roomCode, 'status' => 'finished']);
    $this->assertDatabaseHas('rounds', ['id' => $roundId, 'phase' => 'finished']);

    app(GameService::class)->advanceJudging($roundId, $drawingId);

    $this->assertDatabaseHas('players', [
        'nickname' => 'Host',
        'total_score' => 9,
    ]);

    $results = $this->withHeader('X-Player-Token', $hostToken)
        ->getJson("/api/rooms/{$roomCode}/results");

    $results->assertOk()
        ->assertJsonPath('data.leaderboard.0.nickname', 'Host')
        ->assertJsonPath('data.leaderboard.0.total_score', '9.00')
        ->assertJsonPath('data.leaderboard.0.drawings.0.id', $drawingId)
        ->assertJsonPath('data.leaderboard.0.drawings.0.average_score', '9.00')
        ->assertJsonPath('data.leaderboard.0.drawings.0.comments.0.body', 'Ide yang kreatif!')
        ->assertJsonPath('data.leaderboard.0.drawings.0.comments.0.player_avatar', '🦊');

    $this->withHeader('X-Player-Token', $hostToken)
        ->get("/api/drawings/{$drawingId}/download")
        ->assertOk()
        ->assertHeader('content-type', 'image/png');

    Queue::assertPushed(EndDrawingPhaseJob::class, fn (EndDrawingPhaseJob $job): bool => $job->roundId === $roundId);
    Queue::assertPushed(AdvanceJudgingJob::class, fn (AdvanceJudgingJob $job): bool => $job->roundId === $roundId && $job->drawingId === $drawingId);
    Event::assertDispatched(PlayerJoined::class);
    Event::assertDispatched(RoundStarted::class, fn (RoundStarted $event): bool => $event->drawingStartsAt === $startResponse->json('data.drawing_starts_at')
        && $event->broadcastWith()['drawing_starts_at'] === $startResponse->json('data.drawing_starts_at')
    );
    Event::assertDispatched(RatingSubmitted::class, fn (RatingSubmitted $event): bool => $event->drawingId === $drawingId && $event->ratingsCount === 1
        && $event->broadcastWith() === ['drawing_id' => $drawingId, 'ratings_count' => 1]
    );
    Event::assertDispatched(CommentPosted::class, fn (CommentPosted $event): bool => $event->avatar === '🦊'
        && $event->broadcastWith()['avatar'] === '🦊'
    );
    Event::assertDispatched(RoundFinished::class);
});

it('returns 401 without a player token and 404 for another room player', function () {
    $firstRoom = $this->postJson('/api/rooms', ['nickname' => 'Pemilik Satu']);
    $secondRoom = $this->postJson('/api/rooms', ['nickname' => 'Pemilik Dua']);

    $firstRoom->assertCreated();
    $secondRoom->assertCreated();

    $firstRoomCode = $firstRoom->json('data.room.code');
    $secondRoomCode = $secondRoom->json('data.room.code');
    $secondRoomToken = $secondRoom->json('data.session_token');

    $this->getJson("/api/rooms/{$firstRoomCode}")
        ->assertUnauthorized();

    $this->withHeader('X-Player-Token', $secondRoomToken)
        ->getJson("/api/rooms/{$firstRoomCode}")
        ->assertNotFound();
});
