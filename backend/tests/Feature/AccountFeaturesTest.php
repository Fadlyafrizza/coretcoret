<?php

use App\Models\Drawing;
use App\Models\Player;
use App\Models\Room;
use App\Models\Round;
use App\Models\Theme;
use App\Models\User;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

uses(LazilyRefreshDatabase::class);

function createAccountFeatureRoom(string $code, string $status = 'waiting'): Room
{
    return Room::query()->create([
        'code' => $code,
        'status' => $status,
    ]);
}

function createAccountFeaturePlayer(Room $room, string $nickname, float $score = 0): Player
{
    return $room->players()->create([
        'nickname' => $nickname,
        'session_token' => (string) Str::uuid(),
        'total_score' => $score,
    ]);
}

test('account profile updates the account name without changing a room nickname', function () {
    $user = User::factory()->create();
    $room = createAccountFeatureRoom('ROOM01');
    $player = createAccountFeaturePlayer($room, 'Room Nickname');
    $player->user()->associate($user);
    $player->save();

    $this->actingAs($user, 'web')
        ->patchJson('/api/account/profile', ['name' => 'New Account Name'])
        ->assertOk()
        ->assertJsonPath('data.name', 'New Account Name');

    expect($user->fresh()->name)->toBe('New Account Name');
    expect($player->fresh()->nickname)->toBe('Room Nickname');
});

test('avatar upload replaces and deletes the public file separately from room avatars', function () {
    Storage::fake('public');
    $user = User::factory()->create();
    $room = createAccountFeatureRoom('ROOM02');
    $player = createAccountFeaturePlayer($room, 'Room Nickname');
    $player->avatar = '🎨';
    $player->save();

    $this->actingAs($user, 'web')
        ->postJson('/api/account/avatar', [
            'avatar' => UploadedFile::fake()->image('profile.png', 64, 64),
        ])
        ->assertOk()
        ->assertJsonPath('data.avatar_url', fn (string $url): bool => str_contains($url, '/storage/avatars/'));

    $oldPath = $user->fresh()->avatar_path;
    Storage::disk('public')->assertExists($oldPath);

    $this->postJson('/api/account/avatar', [
        'avatar' => UploadedFile::fake()->image('profile.webp', 64, 64)->mimeType('image/webp'),
    ])->assertOk();

    $newPath = $user->fresh()->avatar_path;
    expect($newPath)->not->toBe($oldPath);
    Storage::disk('public')->assertMissing($oldPath);
    Storage::disk('public')->assertExists($newPath);

    $this->deleteJson('/api/account/avatar')
        ->assertOk()
        ->assertJsonPath('avatar_url', null);

    Storage::disk('public')->assertMissing($newPath);
    expect($player->fresh()->avatar)->toBe('🎨');
});

test('avatar upload rejects files larger than two megabytes', function () {
    $user = User::factory()->create();

    $this->actingAs($user, 'web')
        ->postJson('/api/account/avatar', [
            'avatar' => UploadedFile::fake()->image('large.png')->size(2049),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('avatar');
});

test('verified accounts can explicitly link one active guest player', function () {
    $user = User::factory()->create();
    $activeRoom = createAccountFeatureRoom('ROOM06');
    $activePlayer = createAccountFeaturePlayer($activeRoom, 'Current Room Nickname');

    $this->actingAs($user, 'web')
        ->withHeader('X-Player-Token', $activePlayer->session_token)
        ->postJson('/api/account/link-guest-player')
        ->assertOk()
        ->assertJsonPath('linked', true);

    expect($activePlayer->fresh()->user_id)->toBe($user->id);
    expect($activePlayer->fresh()->nickname)->toBe('Current Room Nickname');
});

test('explicit linking refuses a disconnected guest player', function () {
    $user = User::factory()->create();
    $room = createAccountFeatureRoom('ROOM07');
    $player = createAccountFeaturePlayer($room, 'Disconnected Guest');
    $player->update(['is_connected' => false]);

    $this->actingAs($user, 'web')
        ->withHeader('X-Player-Token', $player->session_token)
        ->postJson('/api/account/link-guest-player')
        ->assertConflict();

    expect($player->fresh()->user_id)->toBeNull();
});

test('account statistics and history include only linked finished games', function () {
    $user = User::factory()->create();
    $otherUser = User::factory()->create();
    $finishedRoom = createAccountFeatureRoom('ROOM03', 'finished');
    $accountPlayer = createAccountFeaturePlayer($finishedRoom, 'Account Guest', 42.5);
    $accountPlayer->user()->associate($user);
    $accountPlayer->save();
    $finishedRoom->update(['creator_player_id' => $accountPlayer->id]);
    createAccountFeaturePlayer($finishedRoom, 'Opponent', 12.5);

    $theme = Theme::query()->create(['title' => 'Account stats theme']);
    $round = Round::query()->create([
        'room_id' => $finishedRoom->id,
        'theme_id' => $theme->id,
        'round_number' => 1,
        'phase' => 'finished',
    ]);
    Drawing::query()->create([
        'round_id' => $round->id,
        'player_id' => $accountPlayer->id,
        'image_path' => 'drawings/account.png',
    ]);

    $otherRoom = createAccountFeatureRoom('ROOM04', 'finished');
    $otherPlayer = createAccountFeaturePlayer($otherRoom, 'Other Account Guest', 99);
    $otherPlayer->user()->associate($otherUser);
    $otherPlayer->save();

    $playingRoom = createAccountFeatureRoom('ROOM05', 'playing');
    $playingPlayer = createAccountFeaturePlayer($playingRoom, 'Still Playing', 100);
    $playingPlayer->user()->associate($user);
    $playingPlayer->save();

    $this->actingAs($user, 'web')
        ->getJson('/api/account/stats')
        ->assertOk()
        ->assertJsonPath('data.rooms_created', 1)
        ->assertJsonPath('data.games_played', 1)
        ->assertJsonPath('data.games_won', 1)
        ->assertJsonPath('data.total_score', 42.5)
        ->assertJsonPath('data.drawings_submitted', 1);

    $this->getJson('/api/account/history')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.room_code', 'ROOM03')
        ->assertJsonPath('data.0.score', 42.5)
        ->assertJsonPath('data.0.place', 1);
});

test('guest tokens do not authenticate accounts and account sessions do not authenticate guest play', function () {
    $room = createAccountFeatureRoom('ROOM08');
    $player = createAccountFeaturePlayer($room, 'Guest Token Owner');

    $this->withHeader('X-Player-Token', $player->session_token)
        ->getJson('/api/account/stats')
        ->assertUnauthorized();

    $this->withoutHeader('X-Player-Token');
    $user = User::factory()->create();

    $this->actingAs($user, 'web')
        ->getJson('/api/rooms/ROOM08')
        ->assertUnauthorized();
});

test('verified users can update their password after confirming the current password', function () {
    $user = User::factory()->create(['password' => Hash::make('PreviousPassword123')]);

    $this->actingAs($user, 'web')
        ->patchJson('/api/account/password', [
            'current_password' => 'PreviousPassword123',
            'password' => 'ReplacementPassword456',
            'password_confirmation' => 'ReplacementPassword456',
        ])
        ->assertOk();

    expect(Hash::check('ReplacementPassword456', $user->fresh()->password))->toBeTrue();

    $this->patchJson('/api/account/password', [
        'current_password' => 'incorrect',
        'password' => 'AnotherPassword789',
        'password_confirmation' => 'AnotherPassword789',
    ])->assertUnprocessable()->assertJsonValidationErrors('current_password');
});

test('linked player resources expose an account avatar without replacing the guest emoji', function () {
    Storage::fake('public');
    $user = User::factory()->create();
    $user->forceFill(['avatar_path' => 'avatars/account.webp'])->save();
    Storage::disk('public')->put('avatars/account.webp', 'avatar');
    $room = createAccountFeatureRoom('ROOM09');
    $player = createAccountFeaturePlayer($room, 'Room Nickname');
    $player->avatar = '🎨';
    $player->user()->associate($user);
    $player->save();

    $this->withHeader('X-Player-Token', $player->session_token)
        ->getJson('/api/rooms/ROOM09')
        ->assertOk()
        ->assertJsonPath('data.players.0.avatar', '🎨')
        ->assertJsonPath('data.players.0.avatar_url', fn (string $url): bool => str_contains($url, '/storage/avatars/account.webp'));
});

test('unverified accounts cannot use account history', function () {
    $unverifiedUser = User::factory()->unverified()->create();

    $this->actingAs($unverifiedUser, 'web')
        ->getJson('/api/account/history')
        ->assertForbidden();
});
