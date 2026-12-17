<?php

use App\Http\Controllers\GameController;
use App\Http\Controllers\RoomController;
use App\Http\Middleware\EnsurePlayer;
use Illuminate\Support\Facades\Route;

Route::post('/rooms', [RoomController::class, 'store'])->name('rooms.store');
Route::post('/rooms/{code}/join', [RoomController::class, 'join'])->name(
    'rooms.join',
);

Route::middleware(EnsurePlayer::class)->group(function (): void {
    Route::get('/rooms/{code}', [RoomController::class, 'show'])->name(
        'rooms.show',
    );
    Route::post('/rooms/{code}/leave', [RoomController::class, 'leave'])->name(
        'rooms.leave',
    );
    Route::post('/rooms/{code}/start', [GameController::class, 'start'])->name(
        'rooms.start',
    );
    Route::post('/rooms/{code}/drawings', [
        GameController::class,
        'submitDrawing',
    ])->name('rooms.drawings.store');
    Route::post('/rooms/{code}/reconnect', [
        RoomController::class,
        'reconnect',
    ])->name('rooms.reconnect');
    Route::get('/rooms/{code}/results', [
        RoomController::class,
        'results',
    ])->name('rooms.results');
    Route::get('/drawings/{drawing}/download', [
        GameController::class,
        'downloadDrawing',
    ])->name('drawings.download');
    Route::post('/drawings/{drawing}/ratings', [
        GameController::class,
        'submitRating',
    ])->name('drawings.ratings.store');
    Route::post('/drawings/{drawing}/comments', [
        GameController::class,
        'postComment',
    ])
        ->middleware('throttle:player-comments')
        ->name('drawings.comments.store');
});
