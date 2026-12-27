<?php

use App\Events\DrawingTimerUpdated;
use App\Jobs\EndDrawingPhaseJob;
use App\Models\Player;
use App\Models\Room;
use App\Models\Round;
use App\Models\Theme;
use App\Services\GameService;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

uses(DatabaseMigrations::class);

/**
 * @param  array<int, bool>  $connections
 * @return array{room: Room, players: list<Player>, round: Round}
 */
function createDrawingPhase(array $connections, int $secondsRemaining = 30): array
{
    $room = Room::query()->create([
        'code' => 'DRAW01',
        'status' => 'playing',
        'max_players' => count($connections),
        'total_rounds' => 1,
        'draw_time' => 60,
        'review_time' => 30,
        'current_round' => 1,
    ]);

    $players = [];
    foreach ($connections as $index => $isConnected) {
        $players[] = $room->players()->create([
            'nickname' => 'Player '.($index + 1),
            'session_token' => (string) Str::uuid(),
            'is_connected' => $isConnected,
        ]);
    }

    $theme = Theme::query()->create([
        'title' => 'Tema gambar',
        'category' => 'Benda',
    ]);

    $round = $room->rounds()->create([
        'theme_id' => $theme->id,
        'round_number' => 1,
        'phase' => 'drawing',
        'drawing_starts_at' => now()->subSeconds(3),
        'drawing_ends_at' => now()->addSeconds($secondsRemaining),
    ]);

    return compact('room', 'players', 'round');
}

function submitTestDrawing(Room $room, Player $player): void
{
    app(GameService::class)->submitDrawing(
        $room->code,
        $player,
        UploadedFile::fake()->image('drawing.png', 16, 16),
    );
}

test('shortens drawing time after every room player has submitted', function () {
    $this->travelTo(now());
    Storage::fake('public');
    Queue::fake();
    Event::fake([DrawingTimerUpdated::class]);
    ['room' => $room, 'players' => $players, 'round' => $round] = createDrawingPhase([true, true]);

    submitTestDrawing($room, $players[0]);
    expect($round->fresh()->drawing_ends_at->timestamp)->toBe(now()->addSeconds(30)->timestamp);

    submitTestDrawing($room, $players[1]);

    expect($round->fresh()->drawing_ends_at->timestamp)->toBe(now()->addSeconds(3)->timestamp);
    Event::assertDispatched(DrawingTimerUpdated::class, fn (DrawingTimerUpdated $event): bool =>
        $event->roomCode === $room->code
        && $event->roundId === $round->id
        && $event->drawingEndsAt === now()->addSeconds(3)->toIso8601String()
    );
    Queue::assertPushed(EndDrawingPhaseJob::class, fn (EndDrawingPhaseJob $job): bool =>
        $job->roundId === $round->id
    );
});

test('a disconnected room player still prevents early drawing completion', function () {
    $this->travelTo(now());
    Storage::fake('public');
    Queue::fake();
    Event::fake([DrawingTimerUpdated::class]);
    ['room' => $room, 'players' => $players, 'round' => $round] = createDrawingPhase([true, true, false]);

    submitTestDrawing($room, $players[0]);
    submitTestDrawing($room, $players[1]);

    expect($round->fresh()->drawing_ends_at->timestamp)->toBe(now()->addSeconds(30)->timestamp);
    Event::assertNotDispatched(DrawingTimerUpdated::class);
    Queue::assertNotPushed(EndDrawingPhaseJob::class);
});

test('does not extend the drawing phase when everyone submits with less than three seconds left', function () {
    $this->travelTo(now());
    Storage::fake('public');
    Queue::fake();
    Event::fake([DrawingTimerUpdated::class]);
    ['room' => $room, 'players' => $players, 'round' => $round] = createDrawingPhase([true, true], 2);

    submitTestDrawing($room, $players[0]);
    submitTestDrawing($room, $players[1]);

    expect($round->fresh()->drawing_ends_at->timestamp)->toBe(now()->addSeconds(2)->timestamp);
    Event::assertNotDispatched(DrawingTimerUpdated::class);
    Queue::assertNotPushed(EndDrawingPhaseJob::class);
});
