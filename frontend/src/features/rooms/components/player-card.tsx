import { Crown } from "lucide-react";
import { Avatar } from "../../../shared/components/avatar";
import type { Player } from "../../../shared/api/types";
import { cn } from "../../../shared/lib/cn";

export function PlayerCard({ player, isMe }: { player: Player; isMe: boolean }) {
  return (
    <div
      className={cn(
        'flex min-h-17 items-center gap-3 rounded-2xl border border-line bg-surface-2 px-3 py-2.5',
        !player.is_connected && 'opacity-55',
        isMe && 'border-accent ring-1 ring-accent',
      )}
    >
      <Avatar name={player.nickname} emoji={player.avatar} size="md" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-bold text-ink">
          <span className="truncate">{player.nickname}</span>
          {player.is_host && <Crown className="size-3.5 shrink-0 text-accent" />}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[0.68rem] font-semibold text-muted">
          {isMe && <span className="text-accent">Kamu</span>}
          {isMe && <span aria-hidden="true">·</span>}
          <span className={player.is_connected ? 'text-success' : 'text-danger'}>
            {player.is_connected ? 'Terhubung' : 'Terputus'}
          </span>
        </p>
      </div>
    </div>
  )
}
