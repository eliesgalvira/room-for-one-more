import type { ReactNode } from 'react'
import { useWidth } from '@/lib/use-width.ts'

/** An SVG drawn at its real pixel width, so labels never shrink. */
export function Canvas({
  label,
  height,
  children,
}: {
  readonly label: string
  readonly height: number | ((width: number) => number)
  readonly children: (width: number) => ReactNode
}) {
  const { ref, width } = useWidth()
  const h = typeof height === 'number' ? height : height(width)
  return (
    <div ref={ref} className="min-w-0">
      <svg
        role="img"
        aria-label={label}
        width={width}
        height={h}
        viewBox={`0 0 ${String(width)} ${String(h)}`}
        className="block max-w-full"
      >
        {children(width)}
      </svg>
    </div>
  )
}
