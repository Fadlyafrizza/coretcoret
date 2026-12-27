import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from './logo'
import { ThemeSwitcher } from './theme-switcher'
import { AudioControl } from '../audio/audio-control'

interface SiteHeaderProps {
  right?: ReactNode
  lead?: ReactNode
  secondary?: ReactNode
  variant?: 'page' | 'game'
  showBack?: boolean
  backTo?: string
  backLabel?: string
}

export function SiteHeader({
  right,
  lead,
  secondary,
  variant = 'page',
  showBack = false,
  backTo = '/',
  backLabel = 'Kembali',
}: SiteHeaderProps) {
  const isGame = variant === 'game'

  return (
    <header
      className={
        isGame
          ? 'sticky top-0 z-30 border-b border-on-bg/10 bg-bg/90 backdrop-blur-md'
          : 'mx-auto w-full max-w-7xl'
      }
    >
      <div className={isGame ? 'mx-auto w-full max-w-375 px-3 sm:px-6' : undefined}>
        <div
          className={
            isGame
              ? 'flex w-full items-center gap-2 py-2.5 sm:gap-3'
              : 'flex w-full items-center justify-between gap-3 px-5 py-5 sm:px-8'
          }
        >
          <div className={isGame ? 'flex min-w-0 items-center gap-2 sm:gap-3' : 'flex items-center gap-3'}>
            <Logo compact={isGame} to={isGame ? '' : '/'} />
            {isGame ? (
              lead
            ) : showBack ? (
              <Link
                to={backTo}
                className="hidden text-sm font-semibold text-on-bg-muted transition hover:text-on-bg sm:inline"
              >
                ← {backLabel}
              </Link>
            ) : null}
          </div>
          <div
            className={
              isGame
                ? 'ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2'
                : 'flex items-center gap-2'
            }
          >
            {right}
            {!isGame && (
              <>
                <Link to="/account" className="btn btn-ghost min-h-11 px-3 text-sm font-bold">
                  Akun
                </Link>
                <AudioControl />
                <ThemeSwitcher />
              </>
            )}
          </div>
        </div>
        {isGame && secondary && (
          <div className="flex items-center justify-center gap-3 border-t border-on-bg/10 py-2.5 sm:gap-5 sm:py-3">
            {secondary}
          </div>
        )}
      </div>
    </header>
  )
}
