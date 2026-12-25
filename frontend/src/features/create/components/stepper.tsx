import { Minus, Plus } from "lucide-react";

export
function Stepper({
  label,
  value,
  min,
  max,
  suffix,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-bold text-ink">{label}</p>
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 p-1.5">
        <button
          type="button"
          className="btn btn-secondary btn-icon size-11"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Kurangi ${label}`}
        >
          <Minus className="size-4" />
        </button>
        <span className="text-center">
          <span className="font-display text-2xl font-extrabold tabular-nums">
            {value}
          </span>
          <span className="ml-1 text-xs font-semibold text-muted">
            {suffix}
          </span>
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-icon size-11"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`Tambah ${label}`}
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}
