import { MessageCircle } from "lucide-react";
import type { ResultDrawing } from "../api/types";
import { formatScore } from "../lib/format";
import { useTilt } from "../lib/tilting";

export function GalleryCard({
  drawing,
  onOpen,
}: {
  drawing: ResultDrawing;
  onOpen: () => void;
}) {
  const tilt = useTilt<HTMLButtonElement>(8);

  return (
    <button ref={tilt} type="button" className="tilting-card text-left" onClick={onOpen}>
      <div className="relative m-2 overflow-hidden rounded-md border border-line bg-canvas">
        <img
          src={drawing.image_url}
          alt={`Gambar ${drawing.theme}`}
          className="aspect-4/3 w-full object-cover"
        />
        <span className="chip absolute left-2 top-2 border-transparent bg-surface/95 text-[0.65rem] text-ink shadow-sm">
          Ronde {drawing.round_number}
        </span>
        <span className="absolute right-2 top-2 rounded-full bg-accent px-2 py-0.5 font-display text-sm font-extrabold text-accent-ink shadow-sm">
          {formatScore(drawing.average_score)}
        </span>
      </div>
      <div className="px-3 pb-3 pt-1">
        <p className="truncate text-sm font-extrabold text-ink">{drawing.theme}</p>
        <p className="mt-0.5 flex items-center gap-1 text-[0.68rem] font-semibold text-muted">
          <MessageCircle className="size-3" />
          {drawing.comments?.length ?? 0} komentar
        </p>
      </div>
    </button>
  );
}
