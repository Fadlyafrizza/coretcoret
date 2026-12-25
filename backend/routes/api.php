<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\AccountStatsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CallController;
use App\Http\Controllers\EmailVerificationController;
use App\Http\Controllers\GameController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Controllers\RoomController;
use App\Http\Middleware\EnsurePlayer;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->name('auth.')->group(function (): void {
    Route::post('/register', [AuthController::class, 'register'])
        ->middleware('throttle:account-auth')
        ->name('register');
    Route::post('/login', [AuthController::class, 'login'])
        ->middleware('throttle:account-auth')
        ->name('login');
    Route::post('/forgot-password', [PasswordResetController::class, 'sendLink'])
        ->middleware('throttle:account-auth')
        ->name('password.email');
    Route::post('/reset-password', [PasswordResetController::class, 'reset'])
        ->middleware('throttle:account-auth')
        ->name('password.update');
    Route::get('/email/verify/{id}/{hash}', [
        EmailVerificationController::class,
        'verify',
    ])
        ->middleware(['signed', 'throttle:account-auth'])
        ->whereNumber('id')
        ->where('hash', '[A-Fa-f0-9]+')
        ->name('verification.verify');

    Route::middleware('auth:sanctum')->group(function (): void {
        Route::get('/me', [AuthController::class, 'me'])->name('me');
        Route::post('/logout', [AuthController::class, 'logout'])->name('logout');
        Route::post('/email/verification-notification', [
            EmailVerificationController::class,
            'send',
        ])
            ->middleware('throttle:account-verification')
            ->name('verification.send');
    });
});

Route::prefix('account')
    ->name('account.')
    ->middleware(['auth:sanctum', 'verified'])
    ->group(function (): void {
        Route::patch('/profile', [AccountController::class, 'updateProfile'])
            ->name('profile.update');
        Route::patch('/password', [AccountController::class, 'updatePassword'])
            ->name('password.update');
        Route::post('/avatar', [AccountController::class, 'uploadAvatar'])
            ->name('avatar.store');
        Route::delete('/avatar', [AccountController::class, 'deleteAvatar'])
            ->name('avatar.destroy');
        Route::post('/link-guest-player', [AccountController::class, 'linkGuestPlayer'])
            ->name('players.link');
        Route::get('/stats', [AccountStatsController::class, 'stats'])
            ->name('stats');
        Route::get('/history', [AccountStatsController::class, 'history'])
            ->name('history');
    });

Route::post('/rooms', [RoomController::class, 'store'])->name('rooms.store');
Route::post('/rooms/{code}/join', [RoomController::class, 'join'])->name(
    'rooms.join',
);

Route::middleware(EnsurePlayer::class)->group(function (): void {
    Route::get('/rooms/{code}', [RoomController::class, 'show'])->name(
        'rooms.show',
    );
    Route::patch('/rooms/{code}/settings', [
        RoomController::class,
        'updateSettings',
    ])->name('rooms.settings.update');
    Route::patch('/rooms/{code}/profile', [
        RoomController::class,
        'updateProfile',
    ])->name('rooms.profile.update');
    Route::get('/rooms/{code}/media-session', [
        CallController::class,
        'mediaSession',
    ])->name('rooms.media-session');
    Route::get('/rooms/{code}/ice-servers', [
        CallController::class,
        'iceServers',
    ])->name('rooms.ice-servers');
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
