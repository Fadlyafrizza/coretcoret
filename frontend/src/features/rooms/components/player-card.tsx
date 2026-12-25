import { Crown, Mic, MicOff, Video, VideoOff } from "lucide-react";
import { Avatar } from "../../../shared/components/avatar";
import type { Player } from "../../../shared/api/types";
import { cn } from "../../../shared/lib/cn";
import { useMediaRoom } from "../../calls/media-context";

export function PlayerCard({ player, isMe }: { player: Player; isMe: boolean }) {
  const media = useMediaRoom();
  const mediaState = media.participants[player.id];
  return (
    <div
      className={cn(
        'flex min-h-17 items-center gap-3 rounded-2xl border border-black/10 px-3 py-2.5 text-[#20231f]',
        isMe && 'border-accent ring-1 ring-accent',
      )}
      style={{ backgroundColor: player.background_color }}
    >
      <Avatar name={player.nickname} emoji={player.avatar} profileColor={player.background_color} imageUrl={player.avatar_url} size="md" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 truncate text-sm font-bold text-[#20231f]">
          <span className="truncate">{player.nickname}</span>
          {player.is_host && <Crown className="size-3.5 shrink-0 text-[#24613c]" />}
        </p>
        <p className="mt-0.5 flex items-center gap-1.5 text-[0.68rem] font-semibold text-[#20231f]">
          {isMe && <span className="text-[#24613c]">Kamu</span>}
          {isMe && <span aria-hidden="true">·</span>}
          <span className={player.is_connected ? 'text-[#20231f]' : 'text-[#20231f]'}>
            {player.is_connected ? 'Terhubung' : 'Terputus'}
          </span>
        </p>
      </div>
      {mediaState && (
        <div
          className="flex shrink-0 items-center gap-1 text-muted"
          aria-label={`Status media ${player.nickname}`}
        >
          <span
            className={cn(
              'grid size-6 place-items-center rounded-full border border-line bg-surface',
              mediaState.mic ? 'text-accent' : 'text-muted',
            )}
            title={mediaState.mic ? 'Mic aktif' : 'Mic mati'}
            aria-label={mediaState.mic ? 'Mic aktif' : 'Mic mati'}
          >
            {mediaState.mic ? <Mic className="size-3" /> : <MicOff className="size-3" />}
          </span>
          <span
            className={cn(
              'grid size-6 place-items-center rounded-full border border-line bg-surface',
              mediaState.cam ? 'text-accent' : 'text-muted',
            )}
            title={mediaState.cam ? 'Kamera aktif' : 'Kamera mati'}
            aria-label={mediaState.cam ? 'Kamera aktif' : 'Kamera mati'}
          >
            {mediaState.cam ? <Video className="size-3" /> : <VideoOff className="size-3" />}
          </span>
        </div>
      )}
    </div>
  )
}
