export interface RailBox {
  readonly top: number
  readonly bottom: number
  readonly depth: 1 | 2
}

const RAIL_X = { 1: 1.5, 2: 13.5 } as const

/** Fumadocs Clerk-style stepped SVG path with diagonal depth connectors. */
export function buildSteppedPath(
  boxes: ReadonlyArray<RailBox>,
): { readonly width: number; readonly d: string } | undefined {
  if (boxes.length === 0) return undefined
  const segments: Array<string> = []
  let maxX = 4

  for (const box of boxes) {
    const x = RAIL_X[box.depth]
    maxX = Math.max(maxX, x + 3)
    segments.push(
      `${segments.length === 0 ? 'M' : 'L'}${String(x)} ${String(box.top)}L${String(x)} ${String(box.bottom)}`,
    )
  }

  return { width: maxX, d: segments.join('') }
}
