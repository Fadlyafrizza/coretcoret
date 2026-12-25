<?php

namespace App\Http\Controllers;

use App\Events\PlayerProfileUpdated;
use App\Http\Requests\UpdateAccountPasswordRequest;
use App\Http\Requests\UpdateAccountProfileRequest;
use App\Http\Requests\UploadAccountAvatarRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AccountPlayerLinker;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Throwable;

class AccountController extends Controller
{
    public function updatePassword(UpdateAccountPasswordRequest $request): JsonResponse
    {
        $user = $this->accountUser($request);
        $user->password = $request->validated('password');
        $user->save();

        return response()->json([
            'message' => 'Password updated.',
        ]);
    }

    public function updateProfile(UpdateAccountProfileRequest $request): UserResource
    {
        $user = $this->accountUser($request);
        $user->name = $request->validated('name');
        $user->save();

        return new UserResource($user);
    }

    public function uploadAvatar(UploadAccountAvatarRequest $request): UserResource
    {
        $user = $this->accountUser($request);
        $oldAvatarPath = $user->avatar_path;
        $newAvatarPath = $request->file('avatar')->storePublicly('avatars', 'public');

        abort_unless(is_string($newAvatarPath), JsonResponse::HTTP_INTERNAL_SERVER_ERROR, 'Avatar upload failed.');

        try {
            $user->avatar_path = $newAvatarPath;
            $user->save();
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($newAvatarPath);

            throw $exception;
        }

        if (is_string($oldAvatarPath)) {
            Storage::disk('public')->delete($oldAvatarPath);
        }

        $this->broadcastUpdatedPlayerProfiles($user);

        return new UserResource($user->refresh());
    }

    public function deleteAvatar(Request $request): JsonResponse
    {
        $user = $this->accountUser($request);
        $oldAvatarPath = $user->avatar_path;

        $user->avatar_path = null;
        $user->save();

        if (is_string($oldAvatarPath)) {
            Storage::disk('public')->delete($oldAvatarPath);
        }

        $this->broadcastUpdatedPlayerProfiles($user);

        return response()->json([
            'avatar_url' => null,
        ]);
    }

    public function linkGuestPlayer(Request $request, AccountPlayerLinker $playerLinker): JsonResponse
    {
        $user = $this->accountUser($request);
        $playerToken = $request->header('X-Player-Token');

        if (! is_string($playerToken) || $playerToken === '') {
            return response()->json([
                'message' => 'An active guest player token is required.',
            ], JsonResponse::HTTP_UNPROCESSABLE_ENTITY);
        }

        if (! $playerLinker->linkActivePlayer($user, $playerToken)) {
            return response()->json([
                'message' => 'This guest player is not active or cannot be linked to this account.',
            ], JsonResponse::HTTP_CONFLICT);
        }

        return response()->json([
            'linked' => true,
        ]);
    }

    private function broadcastUpdatedPlayerProfiles(User $user): void
    {
        $user->players()
            ->where('is_connected', true)
            ->with('room:id,code')
            ->get()
            ->pluck('room.code')
            ->filter()
            ->unique()
            ->each(fn (string $roomCode) => PlayerProfileUpdated::dispatch($roomCode));
    }

    private function accountUser(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, JsonResponse::HTTP_UNAUTHORIZED);

        return $user;
    }
}
