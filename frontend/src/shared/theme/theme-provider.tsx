import { useEffect } from 'react'
import type { PropsWithChildren } from 'react'
import { useThemeStore } from './theme.store'

function applyTheme(theme: string): void {
  const root = document.documentElement
  root.dataset.theme = theme

  const background = getComputedStyle(root).getPropertyValue('--bg').trim()
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')

  if (background && meta) {
    meta.content = background
  }
}

export function ThemeProvider({ children }: PropsWithChildren) {
  const theme = useThemeStore((state) => state.theme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  return <>{children}</>
}
