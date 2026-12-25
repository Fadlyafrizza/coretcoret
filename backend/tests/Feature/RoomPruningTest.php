<?php

use App\Models\Room;
use App\Models\Theme;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

function createPruneRoom(string $status = 'waiting', ?string $nickname = null): array
{
    $room = Room::query()->create([
        'code' => strtoupper(Str::random(6)),
        'status' => $status,
    ]);

    $player = $room->players()->create([
        'nickname' => $nickname ?? 'Player '.$room->id,
        'session_token' => (string) Str::uuid(),
    ]);

    return [$room, $player];
}

function setPruneTimestamps(Room $room, $timestamp, ?int $playerId = null): void
{
    DB::table('rooms')->where('id', $room->id)->update([
        'created_at' => $timestamp,
        'updated_at' => $timestamp,
    ]);

    if ($playerId !== null) {
        DB::table('players')->where('id', $playerId)->update([
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);
    }
}

test('default retention windows are seven days for finished rooms and 24 hours for inactive waiting rooms', function () {
    expect(config('room-pruning.finished_retention_days'))->toBe(7)
        ->and(config('room-pruning.waiting_inactivity_hours'))->toBe(24);
});

test('prunes finished rooms at the retention boundary and removes their files before cascade', function () {
    $this->travelTo(now()->setDate(2026, 12, 24)->setTime(12, 0));
    Storage::fake('public');

    [$finishedRoom, $player] = createPruneRoom('finished');
    $finishedAt = now()->subDays(7);
    setPruneTimestamps($finishedRoom, $finishedAt, $player->id);

    $playerPath = 'avatars/prune-player.png';
    $drawingPath = 'drawings/prune-room/drawing.png';
    DB::table('players')->where('id', $player->id)->update(['avatar' => $playerPath]);
    Storage::disk('public')->put($playerPath, 'avatar');
    Storage::disk('public')->put($drawingPath, 'drawing');

    $theme = Theme::query()->create(['title' => 'Pruning theme']);
    $round = $finishedRoom->rounds()->create([
        'theme_id' => $theme->id,
        'round_number' => 1,
        'phase' => 'finished',
    ]);
    $round->drawings()->create([
        'player_id' => $player->id,
        'image_path' => $drawingPath,
    ]);

    [$recentRoom] = createPruneRoom('finished', 'Recent');

    $this->artisan('rooms:prune')->assertSuccessful();
    $this->artisan('rooms:prune')->assertSuccessful();

    $this->assertDatabaseMissing('rooms', ['id' => $finishedRoom->id]);
    $this->assertDatabaseHas('rooms', ['id' => $recentRoom->id]);
    $this->assertDatabaseMissing('players', ['id' => $player->id]);
    Storage::disk('public')->assertMissing($playerPath);
    Storage::disk('public')->assertMissing($drawingPath);
});

test('prunes waiting rooms only after both room and player activity exceed the inactivity window', function () {
    $this->travelTo(now()->setDate(2026, 12, 24)->setTime(12, 0));

    [$inactiveRoom, $inactivePlayer] = createPruneRoom('waiting', 'Inactive');
    setPruneTimestamps($inactiveRoom, now()->subHours(24), $inactivePlayer->id);

    [$recentPlayerRoom, $recentPlayer] = createPruneRoom('waiting', 'Recently active player');
    setPruneTimestamps($recentPlayerRoom, now()->subDays(2), $recentPlayer->id);
    DB::table('players')->where('id', $recentPlayer->id)->update(['updated_at' => now()->subHour()]);

    [$recentRoom] = createPruneRoom('waiting', 'Recently active room');

    $this->artisan('rooms:prune')->assertSuccessful();

    $this->assertDatabaseMissing('rooms', ['id' => $inactiveRoom->id]);
    $this->assertDatabaseHas('rooms', ['id' => $recentPlayerRoom->id]);
    $this->assertDatabaseHas('rooms', ['id' => $recentRoom->id]);
});

test('retention windows are configurable and playing rooms are never pruned', function () {
    $this->travelTo(now()->setDate(2026, 12, 24)->setTime(12, 0));
    config([
        'room-pruning.finished_retention_days' => 2,
        'room-pruning.waiting_inactivity_hours' => 2,
    ]);

    [$oldFinished] = createPruneRoom('finished', 'Old finished');
    setPruneTimestamps($oldFinished, now()->subDays(3));

    [$recentFinished] = createPruneRoom('finished', 'Recent finished');
    setPruneTimestamps($recentFinished, now()->subDay());

    [$inactiveWaiting, $waitingPlayer] = createPruneRoom('waiting', 'Inactive waiting');
    setPruneTimestamps($inactiveWaiting, now()->subHours(3), $waitingPlayer->id);

    [$playingRoom, $playingPlayer] = createPruneRoom('playing', 'Playing');
    setPruneTimestamps($playingRoom, now()->subDays(30), $playingPlayer->id);

    $this->artisan('rooms:prune')->assertSuccessful();

    $this->assertDatabaseMissing('rooms', ['id' => $oldFinished->id]);
    $this->assertDatabaseHas('rooms', ['id' => $recentFinished->id]);
    $this->assertDatabaseMissing('rooms', ['id' => $inactiveWaiting->id]);
    $this->assertDatabaseHas('rooms', ['id' => $playingRoom->id]);
});

test('does not prune old rooms containing a player linked to a user', function () {
    $this->travelTo(now()->setDate(2026, 12, 24)->setTime(12, 0));

    if (! Schema::hasColumn('players', 'user_id')) {
        Schema::table('players', function ($table): void {
            $table->unsignedBigInteger('user_id')->nullable();
        });
    }

    [$room, $player] = createPruneRoom('finished', 'Linked player');
    setPruneTimestamps($room, now()->subDays(30), $player->id);

    $userId = DB::table('users')->insertGetId([
        'name' => 'Linked user',
        'email' => 'linked-user@example.test',
        'password' => 'not-used-in-test',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    DB::table('players')->where('id', $player->id)->update(['user_id' => $userId]);

    $this->artisan('rooms:prune')->assertSuccessful();

    $this->assertDatabaseHas('rooms', ['id' => $room->id]);
    $this->assertDatabaseHas('players', ['id' => $player->id, 'user_id' => $userId]);
});
