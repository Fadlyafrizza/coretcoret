import { useEffect, useRef } from "react";
import { LogOut, Users } from "lucide-react";
import type { Room, RoundState } from "../../../shared/api/types";
import { Logo } from "../../../shared/components/logo";
import { ThemeSwitcher } from "../../../shared/components/theme-switcher";
import { AudioControl } from "../../../shared/audio/audio-control";
import { playSound } from "../../../shared/audio/audio.service";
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
  const preparation = useCountdown(
    round?.drawing_starts_at,
    roundPreparationSeconds,
  );
  const isPreparing =
    isDrawing && Boolean(round?.drawing_starts_at) && !preparation.expired;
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
  const soundTarget = isPreparing
    ? null
    : isDrawing
      ? round?.drawing_ends_at
      : isJudging
        ? round?.judging_ends_at
        : null;
  const soundCountdown = useCountdown(soundTarget, timerTotal);
  const previousSoundTimer = useRef<{ target: string; seconds: number } | null>(null);

  useEffect(() => {
    if (!soundTarget) {
      previousSoundTimer.current = null;
      return;
    }

    const previous = previousSoundTimer.current;
    if (!previous || previous.target !== soundTarget) {
      previousSoundTimer.current = { target: soundTarget, seconds: soundCountdown.seconds };
      return;
    }

    if (previous.seconds !== soundCountdown.seconds) {
      if (soundCountdown.seconds > 0 && soundCountdown.seconds <= 5) {
        playSound("tick");
      }
      if (previous.seconds > 0 && soundCountdown.seconds === 0) {
        playSound("timeUp");
      }
      previousSoundTimer.current = { target: soundTarget, seconds: soundCountdown.seconds };
    }
  }, [soundCountdown.seconds, soundTarget]);

  return (
    <header className="sticky top-0 z-30 border-b border-on-bg/10 bg-bg/90 backdrop-blur-md">
      <div className="mx-auto w-full max-w-375 px-3 sm:px-6">
        <div className="flex w-full items-center gap-2 py-2.5 sm:gap-3">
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

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!isDrawing && (
              <>
                <span className="block text-[0.6rem] font-extrabold uppercase tracking-[0.14em] text-on-bg sm:hidden">
                  {phaseLabel}
                </span>
                <div className="block rounded-full bg-surface p-1 text-ink shadow-sm sm:hidden">
                  <TimerRing target={timerTarget} total={timerTotal} size={42} />
                </div>
              </>
            )}

            <span className="chip hidden border-on-bg/20 text-on-bg-muted md:inline-flex">
              <Users className="size-3.5" />
              {connectedCount}/{room.max_players}
            </span>

            <AudioControl />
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

        {isDrawing && (
          <div className="flex items-center justify-center gap-3 border-t border-on-bg/10 py-2.5 sm:gap-5 sm:py-3">
            {round?.theme && (
              <div className="min-w-0 max-w-[min(65vw,24rem)]">
                <p className="text-xs font-bold text-on-bg-muted">Tema ronde</p>
                <p className="break-words font-display text-2xl font-extrabold leading-tight text-accent sm:text-3xl">
                  {round.theme.title}
                </p>
              </div>
            )}
            <div className="flex shrink-0 flex-col items-center">
              <span className="text-xs font-bold text-on-bg-muted">
                {isPreparing ? "Mulai dalam" : "Sisa waktu"}
              </span>
              <TimerRing target={timerTarget} total={timerTotal} size={72} />
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
