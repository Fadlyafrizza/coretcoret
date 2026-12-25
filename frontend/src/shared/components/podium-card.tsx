import { Crown } from "lucide-react";
import type { LeaderboardEntry } from "../api/types";
import { cn } from "../lib/cn";
import { Avatar } from "./avatar";
import { formatScore } from "../lib/format";
import { useTilt } from "../lib/tilting";

const podiumOrder = ["order-2", "order-1", "order-3"];

export function PodiumCard({
  entry,
  rank,
  isMe,
}: {
  entry: LeaderboardEntry;
  rank: number;
  isMe: boolean;
}) {
  const isChampion = rank === 1;

  const tilting = useTilt<HTMLDivElement>(3)

  return (
    <div
      ref={tilting}
      data-champion={isChampion || undefined}
      className={cn(
        "tilting-card text-center",
        podiumOrder[rank - 1],
        isChampion
          ? "px-3 pb-5 pt-6 sm:px-4 sm:pb-8 sm:pt-9"
          : "px-2.5 pb-4 pt-5 sm:px-4 sm:py-6",
      )}
    >
      {isChampion && (
        <span className="tape -top-2 left-1/2 -translate-x-1/2 rotate-3" />
      )}
      <span
        className={cn(
          "mx-auto grid place-items-center rounded-full shadow-sm",
          isChampion
            ? "size-9 bg-accent text-accent-ink"
            : "size-7 bg-surface-2 text-muted",
        )}
      >
        {isChampion ? (
          <Crown className="size-4" />
        ) : (
          <span className="text-xs font-black">{rank}</span>
        )}
      </span>

      <Avatar
        name={entry.nickname}
        emoji={entry.avatar}
        profileColor={entry.background_color}
        imageUrl={entry.avatar_url}
        size={isChampion ? "xl" : "lg"}
        className="mx-auto mt-2.5"
      />

      <p className="mt-2 flex flex-col items-center justify-center gap-0.5 font-display text-xs font-extrabold leading-tight text-ink sm:flex-row sm:gap-1 sm:text-lg">
        <span className="line-clamp-2 max-w-full wrap-break-words text-center sm:line-clamp-1 sm:truncate">
          {entry.nickname}
        </span>
        {isMe && (
          <span className="text-[0.58rem] font-bold text-accent sm:text-[0.68rem]">
            (kamu)
          </span>
        )}
      </p>
      <p className="mt-0.5 font-display text-2xl font-extrabold tabular-nums text-ink sm:text-4xl">
        {formatScore(entry.total_score)}
      </p>
      <p className="text-[0.6rem] font-extrabold uppercase tracking-[0.16em] text-muted">
        poin
      </p>
      <p className="mt-1 hidden text-[0.68rem] font-semibold text-muted sm:block">
        {entry.drawings?.length ?? 0} gambar
      </p>
    </div>
  );
}
