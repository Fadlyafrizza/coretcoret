import { cn } from '../lib/cn'
import { playerBackgrounds } from '../lib/player-backgrounds'

interface PlayerBackgroundPickerProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

export function PlayerBackgroundPicker({
  value,
  onChange,
  disabled = false,
}: PlayerBackgroundPickerProps) {
  return (
    <div role="group" aria-label="Warna latar profil pemain" className="flex flex-wrap gap-2">
      {playerBackgrounds.map((option) => {
        const selected = value.toUpperCase() === option.value

        return (
          <button
            key={option.value}
            type="button"
            className={cn(
              'size-11 rounded-full border-2 border-[#20231f] transition hover:scale-105 active:scale-95 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ink focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-50',
              selected ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : '',
            )}
            style={{ backgroundColor: option.value }}
            aria-label={`Pilih warna ${option.label}`}
            aria-pressed={selected}
            title={option.label}
            disabled={disabled}
            onClick={() => onChange(option.value)}
          />
        )
      })}
    </div>
  )
}
