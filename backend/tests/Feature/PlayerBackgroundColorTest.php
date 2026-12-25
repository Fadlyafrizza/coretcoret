<?php

use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function createProfileRoom(): array
{
    $response = test()->postJson('/api/rooms', [
        'nickname' => 'Host',
        'background_color' => '#A9DCC1',
        'max_players' => 4,
        'total_rounds' => 1,
        'draw_time' => 60,
        'judge_time' => 30,
    ])->assertCreated();

    return [
        'code' => $response->json('data.room.code'),
        'token' => $response->json('data.session_token'),
    ];
}

test('guest profile background is persisted and returned with room players', function () {
    $room = createProfileRoom();

    $this->assertDatabaseHas('players', [
        'nickname' => 'Host',
        'background_color' => '#A9DCC1',
    ]);

    $this->withHeader('X-Player-Token', $room['token'])
        ->patchJson("/api/rooms/{$room['code']}/profile", [
            'background_color' => '#A9C8E8',
        ])
        ->assertOk()
        ->assertJsonPath('data.players.0.background_color', '#A9C8E8');
});

test('guest profile rejects colors outside the accessible palette', function () {
    $room = createProfileRoom();

    $this->withHeader('X-Player-Token', $room['token'])
        ->patchJson("/api/rooms/{$room['code']}/profile", [
            'background_color' => '#000000',
        ])
        ->assertUnprocessable();
});
