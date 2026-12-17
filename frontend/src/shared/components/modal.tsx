import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children: ReactNode
  className?: string
  dismissible?: boolean
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
  dismissible = true,
}: ModalProps) {
  const titleId = useId()
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    if (dismissible) {
      closeButtonRef.current?.focus()
    } else {
      dialogRef.current?.focus()
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (dismissible) {
          onClose()
        } else {
          event.preventDefault()
        }
      }

      if (!dismissible && event.key === 'Tab') {
        event.preventDefault()
        dialogRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [dismissible, onClose, open])

  if (!open) {
    return null
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/55 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        className={cn(
          'card relative w-full max-w-lg animate-fade-up overflow-hidden p-6 sm:p-7',
          className,
        )}
      >
        {dismissible && (
          <button
            ref={closeButtonRef}
            type="button"
            className="btn btn-secondary btn-icon absolute right-4 top-4 size-9"
            onClick={onClose}
            aria-label="Tutup"
          >
            <X className="size-4" />
          </button>
        )}
        {title && (
          <div className="mb-4 pr-10">
            <h2 id={titleId} className="font-display text-2xl font-extrabold tracking-tight">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}
