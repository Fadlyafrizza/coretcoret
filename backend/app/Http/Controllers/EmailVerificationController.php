<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class EmailVerificationController extends Controller
{
    public function verify(int $id, string $hash): RedirectResponse
    {
        $user = User::query()->findOrFail($id);

        abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), JsonResponse::HTTP_FORBIDDEN);

        if (! $user->hasVerifiedEmail()) {
            $user->markEmailAsVerified();
        }

        $frontendUrl = rtrim((string) config('services.frontend_url', config('app.url')), '/');

        return redirect()->to($frontendUrl.'/account?verified=1');
    }

    public function send(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, JsonResponse::HTTP_UNAUTHORIZED);

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'email_verified' => true,
            ]);
        }

        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => 'Verification email sent.',
        ], JsonResponse::HTTP_ACCEPTED);
    }
}
