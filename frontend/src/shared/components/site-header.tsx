import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './logo'
import { ThemeSwitcher } from './theme-switcher'
import { AudioControl } from '../audio/audio-control'

interface SiteHeaderProps {
  right?: ReactNode
  showBack?: boolean
  backTo?: string
  backLabel?: string
}

export function SiteHeader({
  right,
  showBack = false,
  backTo = '/',
  backLabel = 'Kembali',
}: SiteHeaderProps) {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8">
      <div className="flex items-center gap-3">
        <Logo />
        {showBack && (
          <Link
            to={backTo}
            className="hidden text-sm font-semibold text-on-bg-muted transition hover:text-on-bg sm:inline"
          >
            ← {backLabel}
          </Link>
        )}
      </div>
      <div className="flex items-center gap-2">
        {right}
        <Link to="/account" className="btn btn-ghost min-h-11 px-3 text-sm font-bold">Akun</Link>
        <AudioControl />
        <ThemeSwitcher />
      </div>
    </header>
  )
}
