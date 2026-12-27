export interface SwitchEntry {
  readonly mac: string
  readonly port: number
}

export type SwitchAction =
  | { readonly kind: 'flood'; readonly ports: ReadonlyArray<number> }
  | { readonly kind: 'forward'; readonly port: number }
  | { readonly kind: 'filter' }

/** Learn from the source, then decide from the destination. */
export function switchFrame(
  table: ReadonlyArray<SwitchEntry>,
  ports: number,
  frame: { readonly src: string; readonly dst: string; readonly port: number },
): { table: Array<SwitchEntry>; action: SwitchAction; learned: boolean } {
  const known = table.find((e) => e.mac === frame.src)
  const learned = known?.port !== frame.port
  const next = [
    ...table.filter((e) => e.mac !== frame.src),
    { mac: frame.src, port: frame.port },
  ].sort((a, b) => a.port - b.port || a.mac.localeCompare(b.mac))
  const target = table.find((e) => e.mac === frame.dst)
  const action: SwitchAction =
    target === undefined || frame.dst === 'broadcast'
      ? {
          kind: 'flood',
          ports: Array.from({ length: ports }, (_, i) => i + 1).filter(
            (p) => p !== frame.port,
          ),
        }
      : target.port === frame.port
        ? { kind: 'filter' }
        : { kind: 'forward', port: target.port }
  return { table: next, action, learned }
}

export interface Trunk {
  readonly id: string
  readonly ends: readonly [number, number]
  readonly cost: number
}

export type PortRole = 'root' | 'designated' | 'blocked'

/**
 * Spanning tree from bridge IDs (lower wins) and path costs. Switches cut off
 * from the rest elect a root of their own.
 */
export function spanningTree(
  bridges: ReadonlyArray<number>,
  trunks: ReadonlyArray<Trunk>,
) {
  const rootOf = new Map(bridges.map((b) => [b, b]))
  bridges.forEach(() => {
    for (const { ends } of trunks) {
      const best = Math.min(...ends.map((b) => rootOf.get(b) ?? b))
      ends.forEach((b) => rootOf.set(b, best))
    }
  })
  const roots = [...new Set(rootOf.values())].sort((a, b) => a - b)
  const cost = new Map(
    bridges.map((b) => [b, roots.includes(b) ? 0 : Number.POSITIVE_INFINITY]),
  )
  const at = (b: number) => cost.get(b) ?? Number.POSITIVE_INFINITY
  bridges.forEach(() => {
    for (const { ends, cost: c } of trunks) {
      const [a, b] = ends
      cost.set(a, Math.min(at(a), at(b) + c))
      cost.set(b, Math.min(at(b), at(a) + c))
    }
  })
  const rootPort = new Map<number, string>()
  for (const b of bridges) {
    if (roots.includes(b)) {
      continue
    }
    const candidates = trunks
      .filter((t) => t.ends.includes(b))
      .map((t) => {
        const other = t.ends[0] === b ? t.ends[1] : t.ends[0]
        return { id: t.id, other, total: at(other) + t.cost }
      })
      .sort(
        (x, y) =>
          x.total - y.total || x.other - y.other || x.id.localeCompare(y.id),
      )
    const best = candidates[0]
    if (best !== undefined) {
      rootPort.set(b, best.id)
    }
  }
  const roles = new Map<string, Map<number, PortRole>>()
  for (const t of trunks) {
    const [a, b] = t.ends
    const designated = at(a) < at(b) || (at(a) === at(b) && a < b) ? a : b
    const other = designated === a ? b : a
    roles.set(
      t.id,
      new Map<number, PortRole>([
        [designated, 'designated'],
        [other, rootPort.get(other) === t.id ? 'root' : 'blocked'],
      ]),
    )
  }
  return { roots, cost, roles }
}

/** Shortest frame that is still on the wire when a far collision returns. */
export function minimumFrameBits(
  mbps: number,
  metres: number,
  metresPerUs = 200,
): number {
  return mbps * ((2 * metres) / metresPerUs)
}

/** Bytes on the wire around an Ethernet payload, preamble and gap included. */
export function wireBytes(payload: number, tagged = false) {
  const body = Math.max(tagged ? 42 : 46, payload)
  const frame = 14 + (tagged ? 4 : 0) + body + 4
  return { padding: body - payload, frame, wire: 8 + frame + 12 }
}
