import { cn } from '../../../shared/lib/cn'

const sizeClasses = {
  sm: 'size-8 text-sm rounded-lg',
  md: 'size-11 text-xl rounded-xl',
  lg: 'size-14 text-2xl rounded-2xl sm:size-16 sm:text-3xl',
} as const

interface RoomCodeProps {
  code: string
  size?: keyof typeof sizeClasses
  className?: string
}

export function RoomCode({ code, size = 'md', className }: RoomCodeProps) {
  return (
    <span
      className={cn('inline-flex items-center gap-1.5', className)}
      aria-label={`Kode room ${code}`}
    >
      {code.split('').map((character, index) => (
        <span
          key={`${character}-${index}`}
          aria-hidden="true"
          className={cn(
            'grid place-items-center border border-line bg-surface-2 font-mono font-extrabold tracking-normal text-ink shadow-sm',
            sizeClasses[size],
          )}
        >
          {character}
        </span>
      ))}
    </span>
  )
}
