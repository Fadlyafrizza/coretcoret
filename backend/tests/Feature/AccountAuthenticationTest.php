<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Foundation\Testing\LazilyRefreshDatabase;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\URL;

uses(LazilyRefreshDatabase::class);

beforeEach(function (): void {
    $this->withHeader('Origin', 'http://localhost:5173');
});

function createAccountGuestRoom(string $nickname): array
{
    $response = test()->postJson('/api/rooms', [
        'nickname' => $nickname,
    ])->assertCreated();

    return [
        'code' => $response->json('data.room.code'),
        'token' => $response->json('data.session_token'),
    ];
}

test('registration creates an unverified session and sends verification mail', function () {
    Notification::fake();

    $response = $this->postJson('/api/auth/register', [
        'name' => 'Account Name',
        'email' => 'Person@Example.com',
        'password' => 'StrongPassword123',
        'password_confirmation' => 'StrongPassword123',
    ]);

    $response->assertCreated()
        ->assertJsonPath('user.name', 'Account Name')
        ->assertJsonPath('user.email', 'person@example.com')
        ->assertJsonPath('user.email_verified', false)
        ->assertJsonPath('verification_required', true);

    $user = User::query()->where('email', 'person@example.com')->firstOrFail();

    expect($user->hasVerifiedEmail())->toBeFalse();
    Notification::assertSentTo($user, VerifyEmail::class);

    $verificationMail = (new VerifyEmail)->toMail($user);
    expect($verificationMail->actionUrl)
        ->toContain('/api/auth/email/verify/'.$user->id.'/'.sha1($user->getEmailForVerification()));

    $this->getJson('/api/auth/me')->assertOk()->assertJsonPath('data.id', $user->id);
});

test('unverified login is limited to verification while guest play stays available', function () {
    $user = User::factory()->unverified()->create();
    $guest = createAccountGuestRoom('Guest Player');

    $this->withHeader('X-Player-Token', $guest['token'])
        ->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])
        ->assertOk()
        ->assertJsonPath('user.email_verified', false)
        ->assertJsonPath('guest_player_linked', false);

    $this->getJson('/api/account/stats')->assertForbidden();
    $this->postJson('/api/auth/email/verification-notification')->assertAccepted();

    $this->withHeader('X-Player-Token', $guest['token'])
        ->getJson('/api/rooms/'.$guest['code'])
        ->assertOk();

    $this->assertDatabaseHas('players', [
        'session_token' => $guest['token'],
        'user_id' => null,
    ]);
});

test('signed verification verifies the matching account email', function () {
    $user = User::factory()->unverified()->create();
    $url = URL::temporarySignedRoute(
        'auth.verification.verify',
        now()->addMinutes(10),
        [
            'id' => $user->id,
            'hash' => sha1($user->getEmailForVerification()),
        ],
    );

    config(['services.frontend_url' => 'https://frontend.example']);

    $this->get($url)->assertRedirect('https://frontend.example/account?verified=1');

    expect($user->fresh()->hasVerifiedEmail())->toBeTrue();
});

test('login links only the explicitly supplied active guest player', function () {
    $user = User::factory()->create();
    $currentGuest = createAccountGuestRoom('Current Guest');
    $otherGuest = createAccountGuestRoom('Other Guest');

    $this->withHeader('X-Player-Token', $currentGuest['token'])
        ->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password',
        ])
        ->assertOk()
        ->assertJsonPath('guest_player_linked', true);

    $this->assertDatabaseHas('players', [
        'session_token' => $currentGuest['token'],
        'user_id' => $user->id,
    ]);
    $this->assertDatabaseHas('players', [
        'session_token' => $otherGuest['token'],
        'user_id' => null,
    ]);
});

test('password reset sends a generic response and accepts a valid token', function () {
    Notification::fake();
    $user = User::factory()->create();

    $this->postJson('/api/auth/forgot-password', ['email' => $user->email])
        ->assertOk()
        ->assertJsonPath('message', 'If the account exists, a password reset email has been sent.');

    Notification::assertSentTo($user, ResetPassword::class);

    $token = Password::createToken($user);

    $this->postJson('/api/auth/reset-password', [
        'email' => $user->email,
        'token' => $token,
        'password' => 'NewStrongPassword456',
        'password_confirmation' => 'NewStrongPassword456',
    ])->assertOk();

    expect(Hash::check('NewStrongPassword456', $user->fresh()->password))->toBeTrue();
});

test('password reset notification links to the configured frontend reset page', function () {
    $user = User::factory()->create(['email' => 'reset@example.test']);
    config(['services.frontend_url' => 'https://frontend.example']);

    $mail = (new ResetPassword('reset-token'))->toMail($user);

    expect($mail->actionUrl)->toBe(
        'https://frontend.example/reset-password?token=reset-token&email=reset%40example.test',
    );
});

test('remember me is off by default and lasts exactly thirty days when requested', function () {
    $user = User::factory()->create();
    $recallerCookieName = Auth::guard('web')->getRecallerName();

    $withoutRemember = $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertOk();

    expect($withoutRemember->getCookie($recallerCookieName, false))->toBeNull();

    $this->travelTo('2026-12-24 12:00:00');

    $withRemember = $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'password',
        'remember' => true,
    ])->assertOk();

    $rememberCookie = $withRemember->getCookie($recallerCookieName, false);
    expect($rememberCookie)->not->toBeNull();
    expect($rememberCookie->getExpiresTime())->toBe(now()->addDays(30)->timestamp);

    $this->travelBack();
});

test('login rejects invalid credentials and throttles repeated attempts', function () {
    $user = User::factory()->create();

    for ($attempt = 0; $attempt < 5; $attempt++) {
        $response = $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'not-the-password',
        ]);

        $response->assertUnauthorized();
    }

    $this->postJson('/api/auth/login', [
        'email' => $user->email,
        'password' => 'not-the-password',
    ])->assertTooManyRequests();
});
