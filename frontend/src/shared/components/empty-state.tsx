import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { DoodleStar } from './doodles'

interface EmptyStateProps {
  title: string
  description: string
  action?: ReactNode
  backTo?: string
  backLabel?: string
}

export function EmptyState({ title, description, action, backTo, backLabel }: EmptyStateProps) {
  return (
    <div className="card relative overflow-hidden p-8 text-center sm:p-12">
      <DoodleStar className="absolute -right-3 -top-3 size-24 text-accent/40" />
      <div className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-surface-2 text-accent">
        <Sparkles className="size-6" />
      </div>
      <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {action}
        {backTo && (
          <Link to={backTo} className="btn btn-secondary">
            <ArrowLeft className="size-4" />
            {backLabel ?? 'Kembali'}
          </Link>
        )}
      </div>
    </div>
  )
}
