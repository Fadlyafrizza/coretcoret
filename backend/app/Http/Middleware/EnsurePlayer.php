<?php

namespace App\Http\Middleware;

use App\Models\Player;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlayer
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->header('X-Player-Token');

        $player = is_string($token) && $token !== ''
            ? Player::query()->where('session_token', $token)->first()
            : null;

        if ($player === null) {
            return response()->json([
                'message' => 'Token pemain tidak valid.',
            ], Response::HTTP_UNAUTHORIZED);
        }

        $request->attributes->set('player', $player);

        return $next($request);
    }
}
