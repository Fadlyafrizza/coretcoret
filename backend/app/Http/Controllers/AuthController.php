<?php

namespace App\Http\Controllers;

use App\Http\Requests\LoginAccountRequest;
use App\Http\Requests\RegisterAccountRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AccountPlayerLinker;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthController extends Controller
{
    public function register(RegisterAccountRequest $request): JsonResponse
    {
        $user = User::query()->create($request->safe()->only([
            'name',
            'email',
            'password',
        ]));

        Auth::guard('web')->login($user);
        $request->session()->regenerate();
        $user->sendEmailVerificationNotification();

        return response()->json([
            'user' => (new UserResource($user))->resolve($request),
            'verification_required' => true,
        ], JsonResponse::HTTP_CREATED);
    }

    public function login(LoginAccountRequest $request, AccountPlayerLinker $playerLinker): JsonResponse
    {
        $guard = Auth::guard('web');

        if ($request->boolean('remember')) {
            $guard->setRememberDuration(60 * 24 * 30);
        }

        if (! $guard->attempt($request->safe()->only(['email', 'password']), $request->boolean('remember'))) {
            return response()->json([
                'message' => 'Email atau password tidak sesuai.',
            ], JsonResponse::HTTP_UNAUTHORIZED);
        }

        $request->session()->regenerate();
        $user = $guard->user();
        $playerToken = $request->header('X-Player-Token');
        $guestPlayerLinked = $user instanceof User
            && $user->hasVerifiedEmail()
            && is_string($playerToken)
            && $playerToken !== ''
            && $playerLinker->linkActivePlayer($user, $playerToken);

        abort_unless($user instanceof User, JsonResponse::HTTP_UNAUTHORIZED);

        return response()->json([
            'user' => (new UserResource($user))->resolve($request),
            'guest_player_linked' => $guestPlayerLinked,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([], JsonResponse::HTTP_NO_CONTENT);
    }

    public function me(Request $request): UserResource
    {
        $user = $request->user();
        abort_unless($user instanceof User, JsonResponse::HTTP_UNAUTHORIZED);

        return new UserResource($user);
    }
}
