<?php

namespace App\Providers;

use App\Models\Player;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        ResetPassword::createUrlUsing(function (User $user, string $token): string {
            $frontendUrl = rtrim((string) config('services.frontend_url', config('app.url')), '/');

            return $frontendUrl.'/reset-password?'.http_build_query([
                'token' => $token,
                'email' => $user->getEmailForPasswordReset(),
            ]);
        });

        VerifyEmail::createUrlUsing(function (User $user): string {
            return URL::temporarySignedRoute(
                'auth.verification.verify',
                now()->addMinutes((int) config('auth.verification.expire', 60)),
                [
                    'id' => $user->getKey(),
                    'hash' => sha1($user->getEmailForVerification()),
                ],
            );
        });

        RateLimiter::for('account-auth', function (Request $request): array {
            $emailInput = $request->input('email');
            $email = is_string($emailInput) ? Str::lower(trim($emailInput)) : '';

            return [
                Limit::perMinute(10)->by('account-auth:ip:'.$request->ip()),
                Limit::perMinute(5)->by('account-auth:email:'.hash('sha256', $email)),
            ];
        });

        RateLimiter::for('account-verification', function (Request $request): Limit {
            $user = $request->user();
            $key = $user instanceof User ? 'user:'.$user->getKey() : 'ip:'.$request->ip();

            return Limit::perHour(5)->by('account-verification:'.$key);
        });

        RateLimiter::for('player-comments', function (Request $request): Limit {
            $player = $request->attributes->get('player');
            $key = $player instanceof Player ? 'player:'.$player->id : 'ip:'.$request->ip();

            return Limit::perSecond(1)
                ->by($key)
                ->response(fn () => response()->json([
                    'message' => 'Komentar hanya dapat dikirim sekali per detik.',
                ], JsonResponse::HTTP_TOO_MANY_REQUESTS));
        });
    }
}
