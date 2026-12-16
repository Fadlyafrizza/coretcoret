<?php

namespace App\Providers;

use App\Models\Player;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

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
