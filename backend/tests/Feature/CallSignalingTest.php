<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function (): void {
    config(['webrtc.enabled' => true]);
});

function createCallRoom(string $nickname = 'Host'): array
{
    $response = test()->postJson('/api/rooms', [
        'nickname' => $nickname,
        'avatar' => '🎨',
        'max_players' => 4,
        'total_rounds' => 1,
        'draw_time' => 60,
        'judge_time' => 30,
    ])->assertCreated();

    return [
        'code' => $response->json('data.room.code'),
        'token' => $response->json('data.session_token'),
        'player_id' => $response->json('data.player.id'),
    ];
}

test('media session requires a valid player token', function () {
    $room = createCallRoom();

    $this->getJson("/api/rooms/{$room['code']}/media-session")
        ->assertUnauthorized();
});

test('media session returns player, room phase access, and ice servers', function () {
    $room = createCallRoom();

    $response = $this->withHeader('X-Player-Token', $room['token'])
        ->getJson("/api/rooms/{$room['code']}/media-session")
        ->assertOk()
        ->assertJsonPath('data.player.id', $room['player_id'])
        ->assertJsonPath('data.room.allow_call_during_drawing', false)
        ->assertJsonPath('data.phase', 'waiting')
        ->assertJsonPath('data.allowed', true);

    expect($response->json('data.ice_servers'))->toBeArray()->not->toBeEmpty();
});

test('disabled media feature returns a clear reason in the room session', function () {
    config(['webrtc.enabled' => false]);
    $room = createCallRoom();

    $this->withHeader('X-Player-Token', $room['token'])
        ->getJson("/api/rooms/{$room['code']}/media-session")
        ->assertOk()
        ->assertJsonPath('data.allowed', false)
        ->assertJsonPath('data.reason', 'Panggilan kamera dan mikrofon belum diaktifkan pada server.');
});

test('only the host can update the drawing call setting', function () {
    $host = createCallRoom('Host');
    $guestResponse = $this->postJson("/api/rooms/{$host['code']}/join", [
        'nickname' => 'Guest',
        'avatar' => '🖌️',
    ])->assertCreated();
    $guestToken = $guestResponse->json('data.session_token');

    $this->withHeader('X-Player-Token', $host['token'])
        ->patchJson("/api/rooms/{$host['code']}/settings", [
            'allow_call_during_drawing' => true,
        ])
        ->assertOk()
        ->assertJsonPath('data.allow_call_during_drawing', true);

    $this->withHeader('X-Player-Token', $guestToken)
        ->patchJson("/api/rooms/{$host['code']}/settings", [
            'allow_call_during_drawing' => false,
        ])
        ->assertStatus(409);

    $this->withHeader('X-Player-Token', $host['token'])
        ->getJson("/api/rooms/{$host['code']}/media-session")
        ->assertOk()
        ->assertJsonPath('data.room.allow_call_during_drawing', true);
});
