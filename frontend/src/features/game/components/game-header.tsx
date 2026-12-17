import { LogOut, Users } from "lucide-react";
import type { Room, RoundState } from "../../../shared/api/types";
import { Logo } from "../../../shared/components/logo";
import { ThemeSwitcher } from "../../../shared/components/theme-switcher";
import { TimerRing } from "../../../shared/components/timer-ring";
import { useCountdown } from "../../../shared/hooks/use-countdown";
import { roundPreparationSeconds } from "../../../shared/lib/round-timing";

interface GameHeaderProps {
  room: Room;
  round: RoundState | null;
  onLeave: () => void;
}

export function GameHeader({ room, round, onLeave }: GameHeaderProps) {
  const players = room.players ?? [];
  const connectedCount = players.filter((player) => player.is_connected).length;
  const isDrawing = round?.phase === "drawing";
  const isJudging = round?.phase === "judging";
  const preparation = useCountdown(round?.drawing_starts_at, roundPreparationSeconds);
  const isPreparing = isDrawing && Boolean(round?.drawing_starts_at) && !preparation.expired;
  const timerTarget = isPreparing
    ? round?.drawing_starts_at
    : isDrawing
      ? round?.drawing_ends_at
      : isJudging
        ? round?.judging_ends_at
        : null;
  const timerTotal = isPreparing
    ? roundPreparationSeconds
    : isDrawing
      ? room.draw_time
      : room.judge_time;
  const phaseLabel = isPreparing
    ? "Bersiap"
    : isDrawing
      ? "Menggambar"
      : isJudging
        ? "Menilai"
        : "Istirahat";

  return (
    <header className="sticky top-0 z-30 border-b border-on-bg/10 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1500px] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-6">
        <Logo compact to="" />

        <div className="min-w-0">
          <p className="truncate text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-on-bg-muted">
            Room{" "}
            <span className="font-mono tracking-[0.18em] text-accent">
              {room.code}
            </span>
          </p>
          <p className="truncate text-xs font-bold text-on-bg sm:text-sm">
            Ronde {round?.round_number ?? room.current_round}
            <span className="text-on-bg-muted"> / {room.total_rounds}</span>
          </p>
        </div>

        {round?.theme && (
          <span className="chip ml-2 hidden max-w-[240px] border-on-bg/20 text-on-bg lg:inline-flex">
            <span className="truncate">{round.theme.title}</span>
          </span>
        )}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <span className="text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-on-bg sm:text-[0.68rem] block sm:hidden">
            {phaseLabel}
          </span>
          <div className="rounded-full bg-surface p-1 text-ink shadow-sm block sm:hidden">
            <TimerRing target={timerTarget} total={timerTotal} size={42} />
          </div>

          <span className="chip hidden border-on-bg/20 text-on-bg-muted md:inline-flex">
            <Users className="size-3.5" />
            {connectedCount}/{room.max_players}
          </span>

          <ThemeSwitcher />

          <button
            type="button"
            className="btn btn-danger btn-icon size-10 border border-on-bg/20"
            onClick={onLeave}
            aria-label="Keluar dari game"
            title="Keluar dari game"
          >
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
