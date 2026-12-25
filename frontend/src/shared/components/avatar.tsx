import type { CSSProperties } from 'react'
import { avatarBackground, initialsFor } from '../lib/avatar'
import { cn } from '../lib/cn'

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const sizeClasses: Record<AvatarSize, string> = {
  xs: 'size-7 text-sm',
  sm: 'size-9 text-base',
  md: 'size-11 text-xl',
  lg: 'size-14 text-2xl',
  xl: 'size-20 text-4xl',
  '2xl': 'size-28 text-6xl',
}

interface AvatarProps {
  name: string
  emoji?: string | null
  profileColor?: string | null
  imageUrl?: string | null
  size?: AvatarSize
  className?: string
  style?: CSSProperties
}

export function Avatar({ name, emoji, profileColor, imageUrl, size = 'md', className, style }: AvatarProps) {
  const fallback = initialsFor(name)
  const background = avatarBackground(name)

  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center overflow-hidden rounded-full border border-black/10 font-bold text-[#20231f] shadow-sm',
        sizeClasses[size],
        className,
      )}
      style={{ backgroundColor: profileColor ?? background, ...style }}
      title={name}
      aria-hidden="true"
    >
      {imageUrl ? <img src={imageUrl} alt="" width="112" height="112" className="size-full object-cover" /> : emoji ? <span className="leading-none">{emoji}</span> : <span>{fallback}</span>}
    </span>
  )
}
