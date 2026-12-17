import { cn } from "../../../shared/lib/cn";

export function OptionChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-3 py-1.5 text-xs font-bold transition",
        active
          ? "border-accent bg-accent text-accent-ink"
          : "border-line bg-surface-2 text-muted hover:border-accent/60 hover:text-ink",
      )}
    >
      {label}
    </button>
  );
}
