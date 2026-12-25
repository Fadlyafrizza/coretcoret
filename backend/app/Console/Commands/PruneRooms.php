<?php

namespace App\Console\Commands;

use App\Models\Room;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class PruneRooms extends Command
{
    protected $signature = 'rooms:prune';

    protected $description = 'Delete old guest-only rooms and their stored files';

    public function handle(): int
    {
        $finishedCutoff = now()->subDays((int) config('room-pruning.finished_retention_days', 7));
        $waitingCutoff = now()->subHours((int) config('room-pruning.waiting_inactivity_hours', 24));
        $hasPlayerUserId = Schema::hasColumn('players', 'user_id');
        $pruned = 0;

        Room::query()
            ->where(function (Builder $rooms) use ($finishedCutoff, $waitingCutoff): void {
                $rooms
                    ->where(function (Builder $finished) use ($finishedCutoff): void {
                        $finished
                            ->where('status', 'finished')
                            ->where('updated_at', '<=', $finishedCutoff);
                    })
                    ->orWhere(function (Builder $waiting) use ($waitingCutoff): void {
                        $waiting
                            ->where('status', 'waiting')
                            ->where('updated_at', '<=', $waitingCutoff)
                            ->whereDoesntHave('players', function (Builder $players) use ($waitingCutoff): void {
                                $players->where(function (Builder $activity) use ($waitingCutoff): void {
                                    $activity
                                        ->where('updated_at', '>', $waitingCutoff)
                                        ->orWhere('created_at', '>', $waitingCutoff);
                                });
                            });
                    });
            })
            ->when($hasPlayerUserId, function (Builder $rooms): void {
                $rooms->whereDoesntHave('players', fn (Builder $players) => $players->whereNotNull('user_id'));
            })
            ->select('id')
            ->orderBy('id')
            ->chunkById(100, function ($rooms) use ($finishedCutoff, $waitingCutoff, $hasPlayerUserId, &$pruned): void {
                foreach ($rooms as $candidate) {
                    $deleted = DB::transaction(function () use ($candidate, $finishedCutoff, $waitingCutoff, $hasPlayerUserId): bool {
                        $room = Room::query()
                            ->whereKey($candidate->id)
                            ->lockForUpdate()
                            ->first();

                        if ($room === null || ! $this->isPrunable($room, $finishedCutoff, $waitingCutoff, $hasPlayerUserId)) {
                            return false;
                        }

                        if (! $this->deleteRoomFiles($room)) {
                            return false;
                        }

                        return (bool) $room->delete();
                    });

                    if ($deleted) {
                        $pruned++;
                        $this->line("Pruned room {$candidate->id}.");
                    }
                }
            });

        $this->info("Pruned {$pruned} room(s).");

        return self::SUCCESS;
    }

    private function isPrunable(Room $room, $finishedCutoff, $waitingCutoff, bool $hasPlayerUserId): bool
    {
        if ($hasPlayerUserId && $room->players()->whereNotNull('user_id')->exists()) {
            return false;
        }

        if ($room->status === 'finished') {
            return $room->updated_at !== null && $room->updated_at->lessThanOrEqualTo($finishedCutoff);
        }

        if ($room->status !== 'waiting' || $room->updated_at === null || $room->updated_at->greaterThan($waitingCutoff)) {
            return false;
        }

        return ! $room->players()
            ->where(function ($activity) use ($waitingCutoff): void {
                $activity
                    ->where('updated_at', '>', $waitingCutoff)
                    ->orWhere('created_at', '>', $waitingCutoff);
            })
            ->exists();
    }

    private function deleteRoomFiles(Room $room): bool
    {
        $avatarPaths = $room->players()
            ->pluck('avatar')
            ->map(fn (?string $path): ?string => $this->managedPath($path, 'avatars'))
            ->filter()
            ->unique()
            ->values();

        $drawingPaths = DB::table('drawings')
            ->join('rounds', 'rounds.id', '=', 'drawings.round_id')
            ->where('rounds.room_id', $room->id)
            ->pluck('drawings.image_path')
            ->map(fn (?string $path): ?string => $this->managedPath($path, 'drawings'))
            ->filter()
            ->unique()
            ->values();

        if ($avatarPaths->isNotEmpty()) {
            $sharedAvatarPaths = DB::table('players')
                ->where('room_id', '!=', $room->id)
                ->whereIn('avatar', $avatarPaths)
                ->pluck('avatar');
            $avatarPaths = $avatarPaths->diff($sharedAvatarPaths)->values();
        }

        if ($drawingPaths->isNotEmpty()) {
            $sharedDrawingPaths = DB::table('drawings')
                ->join('rounds', 'rounds.id', '=', 'drawings.round_id')
                ->where('rounds.room_id', '!=', $room->id)
                ->whereIn('drawings.image_path', $drawingPaths)
                ->pluck('drawings.image_path');
            $drawingPaths = $drawingPaths->diff($sharedDrawingPaths)->values();
        }

        $paths = $avatarPaths->merge($drawingPaths)->unique()->values()->all();

        return $paths === [] || Storage::disk('public')->delete($paths);
    }

    private function managedPath(?string $path, string $directory): ?string
    {
        if ($path === null || ! str_starts_with($path, $directory.'/') || str_contains($path, '\\')) {
            return null;
        }

        foreach (explode('/', $path) as $segment) {
            if ($segment === '' || $segment === '.' || $segment === '..') {
                return null;
            }
        }

        return $path;
    }
}
