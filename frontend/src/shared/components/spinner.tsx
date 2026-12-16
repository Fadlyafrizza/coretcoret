import { LoaderCircle } from 'lucide-react'
import { cn } from '../lib/cn'

export function Spinner({ className }: { className?: string }) {
  return <LoaderCircle className={cn('size-5 animate-spin', className)} aria-hidden="true" />
}

export function LoadingScreen({ label = 'Memuat…' }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-bg px-5 text-on-bg">
      <div className="flex flex-col items-center gap-3">
        <Spinner className="size-8 text-accent" />
        <p className="text-sm font-semibold text-on-bg-muted">{label}</p>
      </div>
    </div>
  )
}
