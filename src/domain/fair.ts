const EPS = 1e-9

export interface FairLink {
  readonly id: string
  readonly capacity: number
}

export interface FairFlow {
  readonly id: string
  readonly links: ReadonlyArray<string>
  readonly weight?: number
}

export interface FairRound {
  readonly link: string
  /** Capacity left for the flows that are still undecided. */
  readonly residual: number
  /** Rate per unit of weight. */
  readonly share: number
  readonly fixed: ReadonlyArray<{ id: string; rate: number }>
  readonly shares: ReadonlyArray<{ link: string; share: number }>
}

/** Weighted max-min fairness, one bottleneck per round. */
export function maxMinFair(
  links: ReadonlyArray<FairLink>,
  flows: ReadonlyArray<FairFlow>,
): { rates: Map<string, number>; rounds: Array<FairRound> } {
  const rates = new Map<string, number>()
  const rounds: Array<FairRound> = []
  while (rates.size < flows.length) {
    const shares = links.flatMap((link) => {
      const crossing = flows.filter((f) => f.links.includes(link.id))
      const open = crossing.filter((f) => !rates.has(f.id))
      if (open.length === 0) {
        return []
      }
      const taken = crossing.reduce((s, f) => s + (rates.get(f.id) ?? 0), 0)
      const weight = open.reduce((s, f) => s + (f.weight ?? 1), 0)
      const residual = link.capacity - taken
      return [{ link: link.id, residual, share: residual / weight, open }]
    })
    const tightest = shares.reduce<(typeof shares)[number] | undefined>(
      (best, s) =>
        best === undefined || s.share < best.share - EPS ? s : best,
      undefined,
    )
    if (tightest === undefined) {
      throw new Error('Every flow must cross at least one link')
    }
    const fixed = tightest.open.map((f) => ({
      id: f.id,
      rate: tightest.share * (f.weight ?? 1),
    }))
    fixed.forEach((f) => rates.set(f.id, f.rate))
    rounds.push({
      link: tightest.link,
      residual: tightest.residual,
      share: tightest.share,
      fixed,
      shares: shares.map(({ link, share }) => ({ link, share })),
    })
  }
  return { rates, rounds }
}

/** Equal split of what is left once every minimum has been granted. */
export function minimumPlusEqual(
  capacity: number,
  minima: ReadonlyArray<number>,
): Array<number> {
  const spare = capacity - minima.reduce((a, b) => a + b, 0)
  return minima.map((m) => m + spare / minima.length)
}

/** Whole link split in proportion to the minima. */
export function proportionalToMinimum(
  capacity: number,
  minima: ReadonlyArray<number>,
): Array<number> {
  const total = minima.reduce((a, b) => a + b, 0)
  return minima.map((m) => (capacity * m) / total)
}

export type Direction = 'cw' | 'ccw'

export interface RingFlow {
  readonly id: string
  readonly from: number
  readonly to: number
  readonly direction: Direction
  readonly weight?: number
}

export type Protection = 'wrap' | 'reroute'

const mod = (n: number, m: number) => ((n % m) + m) % m
const stepOf = (d: Direction) => (d === 'cw' ? 1 : -1)
const opposite = (d: Direction): Direction => (d === 'cw' ? 'ccw' : 'cw')

/** The span index i joins node i and node i + 1. */
function spanBetween(a: number, b: number, nodes: number) {
  return mod(b - a, nodes) === 1 ? a : b
}

/**
 * Nodes visited on a double counter-rotating ring. When the path meets the cut
 * span the frame turns round onto the other ring and leaves at its destination.
 */
export function ringPath(
  flow: RingFlow,
  nodes: number,
  cut?: number,
  protection: Protection = 'wrap',
): Array<number> {
  const walk = (start: number, d: Direction): Array<number> => {
    const path = [start]
    let at = start
    while (at !== flow.to) {
      const next = mod(at + stepOf(d), nodes)
      if (cut !== undefined && spanBetween(at, next, nodes) === cut) {
        return path
      }
      path.push(next)
      at = next
    }
    return path
  }
  const out = walk(flow.from, flow.direction)
  if (out.at(-1) === flow.to) {
    return out
  }
  if (protection === 'reroute') {
    return walk(flow.from, opposite(flow.direction))
  }
  const turn = out.at(-1) ?? flow.from
  return [...out, ...walk(turn, opposite(flow.direction)).slice(1)]
}

export function ringLinkId(a: number, b: number) {
  return `${String(a)}>${String(b)}`
}

/** What each directed link carries when every flow keeps to its path. */
export function linkLoads(
  paths: ReadonlyArray<ReadonlyArray<number>>,
  rates: ReadonlyArray<number>,
): Map<string, number> {
  const loads = new Map<string, number>()
  paths.forEach((path, i) => {
    path.slice(0, -1).forEach((node, k) => {
      const id = ringLinkId(node, path[k + 1] ?? node)
      loads.set(id, (loads.get(id) ?? 0) + (rates[i] ?? 0))
    })
  })
  return loads
}

/** Every directed link of the ring, with the flows that cross it. */
export function ringFairness(
  nodes: number,
  capacity: number,
  flows: ReadonlyArray<RingFlow>,
  cut?: number,
  protection: Protection = 'wrap',
) {
  const paths = flows.map((f) => ringPath(f, nodes, cut, protection))
  const links = Array.from({ length: nodes }, (_, i) => i).flatMap((i) => {
    const j = mod(i + 1, nodes)
    return i === cut
      ? []
      : [
          { id: ringLinkId(i, j), capacity },
          { id: ringLinkId(j, i), capacity },
        ]
  })
  const fairFlows = flows.map((f, i): FairFlow => {
    const path = paths[i] ?? []
    return {
      id: f.id,
      links: path
        .slice(0, -1)
        .map((node, k) => ringLinkId(node, path[k + 1] ?? node)),
      weight: f.weight ?? 1,
    }
  })
  return { paths, links, flows: fairFlows, ...maxMinFair(links, fairFlows) }
}
