export function linear(
  [d0, d1]: readonly [number, number],
  [r0, r1]: readonly [number, number],
) {
  return (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)
}

/** Round tick positions covering [0, max] in about `count` steps. */
export function ticks(max: number, count = 5): Array<number> {
  const raw = max / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw)
  const size = step ?? raw
  return Array.from({ length: Math.floor(max / size + 1e-9) + 1 }, (_, i) =>
    Number((i * size).toPrecision(12)),
  )
}
