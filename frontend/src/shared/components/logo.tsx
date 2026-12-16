import { Link } from 'react-router-dom'
import { cn } from '../lib/cn'

interface LogoProps {
  compact?: boolean
  className?: string
  to?: string
}

export function Logo({ compact = false, className, to = '/' }: LogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-[13px] bg-surface text-ink shadow-sm">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4.5 16.5c2.2-4.7 4.1-1.2 6.1-5.5 2-4.2 4.4-1.4 6.4-4.4" />
          <path d="M14.5 5.5 19 3l-1.3 5.1" className="text-accent" />
        </svg>
      </span>
      {!compact && (
        <span className="font-display text-[1.35rem] font-extrabold tracking-[-0.04em]">
          coret<span className="text-accent">yuk</span>
        </span>
      )}
    </span>
  )

  if (!to) {
    return content
  }

  return (
    <Link to={to} aria-label="CoretYuk — ke beranda" className="inline-flex">
      {content}
    </Link>
  )
}
