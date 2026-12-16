import { BarChart3 } from "lucide-react";
import type { LeaderboardEntry } from "../api/types";
import { Avatar } from "./avatar";
import { formatScore } from "../lib/format";
import { cn } from "../lib/cn";

export function LeaderboardCard({
  leaderboard,
  myNickname,
}: {
  leaderboard: LeaderboardEntry[];
  myNickname: string | null;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Papan skor</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink">
            Urutan akhir
          </h2>
        </div>
        <span className="grid size-10 place-items-center rounded-2xl bg-surface-2 text-accent">
          <BarChart3 className="size-5" />
        </span>
      </div>

      <ol className="mt-4 divide-y divide-line">
        {leaderboard.map((entry, index) => {
          const isMe = entry.nickname === myNickname;

          return (
            <li
              key={entry.nickname}
              className={cn(
                "flex items-center gap-3 py-2.5",
                isMe && "rounded-xl bg-accent/10 px-2",
              )}
            >
              <span className="w-6 shrink-0 text-center font-display text-sm font-extrabold tabular-nums text-muted">
                {index + 1}
              </span>
              <Avatar name={entry.nickname} emoji={entry.avatar} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm font-extrabold text-ink">
                  <span className="truncate">{entry.nickname}</span>
                  {isMe && (
                    <span className="shrink-0 rounded-full bg-accent px-1.5 py-0.5 text-[0.55rem] font-black uppercase tracking-wider text-accent-ink">
                      Kamu
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[0.68rem] font-semibold text-muted">
                  {entry.drawings?.length ?? 0} gambar dinilai
                </p>
              </div>
              <p className="shrink-0 text-right">
                <span className="font-display text-xl font-extrabold tabular-nums text-ink">
                  {formatScore(entry.total_score)}
                </span>
                <span className="ml-1 text-[0.65rem] font-bold text-muted">
                  poin
                </span>
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
