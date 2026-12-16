import { avatarEmojis } from '../lib/avatar'
import { cn } from '../lib/cn'

interface AvatarPickerProps {
  value: string
  onChange: (emoji: string) => void
}

export function AvatarPicker({ value, onChange }: AvatarPickerProps) {
  return (
    <div className="grid grid-cols-8 gap-1.5">
      {avatarEmojis.map((emoji) => {
        const selected = value === emoji

        return (
          <button
            key={emoji}
            type="button"
            aria-label={`Pilih avatar ${emoji}`}
            aria-pressed={selected}
            onClick={() => onChange(emoji)}
            className={cn(
              'grid aspect-square place-items-center rounded-xl border text-xl transition hover:-translate-y-0.5 hover:border-accent',
              selected
                ? 'border-accent bg-accent/15 ring-2 ring-accent ring-offset-0'
                : 'border-line bg-surface-2',
            )}
          >
            {emoji}
          </button>
        )
      })}
    </div>
  )
}
