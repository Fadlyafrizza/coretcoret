import {
  Check,
  Circle,
  Eraser,
  Highlighter,
  Minus,
  PaintBucket,
  Paintbrush,
  Pencil,
  Redo2,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../../../shared/lib/cn";
import { useDrawingStore } from "../../../shared/hooks/canvas-store";
import type { DrawingTool } from "../../../shared/hooks/canvas-store";

const brushSizes = [
  { value: 2, label: "Sangat tipis" },
  { value: 4, label: "Tipis", shortcut: "1" },
  { value: 7, label: "Agak tipis" },
  { value: 10, label: "Sedang", shortcut: "2" },
  { value: 16, label: "Agak tebal" },
  { value: 22, label: "Tebal", shortcut: "3" },
  { value: 32, label: "Sangat tebal" },
];

const toolOptions: {
  tool: DrawingTool;
  label: string;
  shortcut: string;
  icon: LucideIcon;
}[] = [
  { tool: "pencil", label: "Pensil", shortcut: "P", icon: Pencil },
  { tool: "marker", label: "Marker", shortcut: "M", icon: Paintbrush },
  {
    tool: "highlighter",
    label: "Highlighter",
    shortcut: "H",
    icon: Highlighter,
  },
  { tool: "fill", label: "Isi warna", shortcut: "G", icon: PaintBucket },
  { tool: "line", label: "Garis", shortcut: "L", icon: Minus },
  { tool: "rectangle", label: "Persegi", shortcut: "R", icon: Square },
  { tool: "circle", label: "Lingkaran", shortcut: "C", icon: Circle },
  { tool: "eraser", label: "Penghapus", shortcut: "E", icon: Eraser },
];

interface DrawingToolbarProps {
  onDone: () => void;
  submitted: boolean;
  disabled?: boolean;
  canSubmit: boolean;
}

export function DrawingToolbar({
  onDone,
  submitted,
  disabled = false,
  canSubmit,
}: DrawingToolbarProps) {
  const color = useDrawingStore((state) => state.color);
  const brushSize = useDrawingStore((state) => state.brushSize);
  const activeTool = useDrawingStore((state) => state.activeTool);
  const strokes = useDrawingStore((state) => state.strokes);
  const past = useDrawingStore((state) => state.past);
  const future = useDrawingStore((state) => state.future);
  const setBrushSize = useDrawingStore((state) => state.setBrushSize);
  const setActiveTool = useDrawingStore((state) => state.setActiveTool);
  const undo = useDrawingStore((state) => state.undo);
  const redo = useDrawingStore((state) => state.redo);
  const clear = useDrawingStore((state) => state.clear);

  const strokePreviewWidth = Math.max(2, Math.min(9, brushSize / 2.5));
  const strokePreviewOpacity =
    activeTool === "highlighter" ? 0.35 : activeTool === "pencil" ? 0.72 : 1;
  const strokePreviewDash = activeTool === "pencil" ? "3 2" : undefined;

  return (
    <div className="card min-w-0 p-3 sm:p-4">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label="Ketebalan garis"
          >
            {brushSizes.map((size) => (
              <button
                key={size.value}
                type="button"
                aria-label={`Ketebalan ${size.label.toLowerCase()}${size.shortcut ? ` (${size.shortcut})` : ""}`}
                aria-pressed={brushSize === size.value}
                title={`${size.label}${size.shortcut ? ` (${size.shortcut})` : ""}`}
                disabled={disabled}
                onClick={() => setBrushSize(size.value)}
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-xl border transition",
                  brushSize === size.value
                    ? "border-accent bg-accent/15"
                    : "border-line bg-surface-2 hover:border-accent/60",
                )}
              >
                <span
                  className="rounded-full bg-ink"
                  style={{
                    width: Math.max(4, size.value / 2.2),
                    height: Math.max(4, size.value / 2.2),
                  }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              className="btn btn-secondary btn-icon size-11"
              aria-label="Undo (Ctrl+Z)"
              title="Undo (Ctrl+Z)"
              disabled={disabled || past.length === 0}
              onClick={undo}
            >
              <Undo2 className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-icon size-11"
              aria-label="Redo (Ctrl+Shift+Z)"
              title="Redo (Ctrl+Shift+Z)"
              disabled={disabled || future.length === 0}
              onClick={redo}
            >
              <Redo2 className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-icon size-11"
              aria-label="Hapus semua coretan"
              title="Hapus semua coretan"
              disabled={disabled || strokes.length === 0}
              onClick={clear}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div
            className="flex min-w-0 flex-1 flex-wrap items-center gap-1"
            role="group"
            aria-label="Pilih alat gambar"
          >
            {toolOptions.map(({ tool, label, shortcut, icon: Icon }) => {
              const selected = activeTool === tool;

              return (
                <button
                  key={tool}
                  type="button"
                  className={cn(
                    "btn btn-icon size-11 shrink-0 border",
                    selected
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-line bg-surface-2 text-ink hover:border-accent/60",
                  )}
                  aria-label={`${label} (${shortcut})`}
                  aria-pressed={selected}
                  title={`${label} (${shortcut})`}
                  disabled={disabled}
                  onClick={() => setActiveTool(tool)}
                >
                  <Icon className="size-4" aria-hidden="true" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary min-h-11 shrink-0"
            onClick={onDone}
            disabled={disabled || submitted || !canSubmit}
          >
            <Check className="size-4" aria-hidden="true" />
            {submitted ? "Terkirim" : "Selesai"}
          </button>
        </div>

        <div
          className="flex min-w-14 shrink-0 items-center justify-center px-1"
          aria-hidden="true"
        >
          <svg viewBox="0 0 44 20" className="h-5 w-11">
            <path
              d="M3 13 C10 4, 17 17, 24 9 S36 6, 41 10"
              fill="none"
              stroke={color}
              strokeWidth={strokePreviewWidth}
              strokeLinecap={activeTool === "marker" ? "square" : "round"}
              strokeDasharray={strokePreviewDash}
              opacity={strokePreviewOpacity}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
