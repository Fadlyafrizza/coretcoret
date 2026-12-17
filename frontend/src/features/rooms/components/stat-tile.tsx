import type { ReactNode } from "react"

export function StatTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode
  label: string
  value: string
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-3">
      <span className="flex items-center gap-1.5 text-[0.65rem] font-bold uppercase tracking-wider text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </span>
      <p className="mt-1 font-display text-xl font-extrabold text-ink">{value}</p>
    </div>
  )
}
