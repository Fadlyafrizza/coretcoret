interface DoodleProps {
  className?: string
  preserveAspectRatio?: string
}

function doodleClassName(className?: string): string {
  return ['filter-pencil', className].filter(Boolean).join(' ')
}

export function DoodleStar({ className }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={doodleClassName(className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M50 10v18M50 72v18M10 50h18M72 50h18M22 22l13 13M65 65l13 13M78 22 65 35M35 65 22 78" />
      <path d="M50 35c7 0 15 8 15 15s-8 15-15 15-15-8-15-15 8-15 15-15Z" />
    </svg>
  )
}

export function DoodleSquiggle({ className }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 60"
      className={doodleClassName(className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
    >
      <path d="M6 32c18-28 34 28 52 0s34 28 52 0 34 28 52 0 26 10 32 2" />
    </svg>
  )
}

export function DoodleUnderline({ className, preserveAspectRatio }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 300 26"
      className={doodleClassName(className)}
      preserveAspectRatio={preserveAspectRatio}
      fill="none"
      stroke="currentColor"
      strokeWidth="7"
      strokeLinecap="round"
    >
      <path d="M6 18c48-12 110-14 176-8 38 3 72 8 112 10" />
    </svg>
  )
}

export function DoodleArrow({ className }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 120"
      className={doodleClassName(className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 100c8-38 34-64 76-72" />
      <path d="M74 18l22 8-6 23" />
    </svg>
  )
}

export function DoodleSpiral({ className }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={doodleClassName(className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="5"
      strokeLinecap="round"
    >
      <path d="M50 50c0-6 5-10 11-8 8 3 10 15 3 22-10 10-28 5-30-9-3-18 16-29 32-21 17 8 18 33 4 45-16 14-43 7-50-13" />
    </svg>
  )
}

export function DoodleDots({ className }: DoodleProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 80"
      className={doodleClassName(className)}
      fill="currentColor"
    >
      {Array.from({ length: 4 }).map((_, row) =>
        Array.from({ length: 4 }).map((__, column) => (
          <circle key={`${row}-${column}`} cx={8 + column * 20} cy={8 + row * 20} r="3.5" />
        )),
      )}
    </svg>
  )
}
