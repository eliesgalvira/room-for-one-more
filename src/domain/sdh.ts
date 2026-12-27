export const STM1_MBPS = 155.52
export const TUG2_PER_VC3 = 7
export const VC3_PER_STM1 = 3
export const TUG2_PER_STM1 = TUG2_PER_VC3 * VC3_PER_STM1

export type Container = 'VC-11' | 'VC-12' | 'VC-2' | 'VC-3'

export const CONTAINERS: ReadonlyArray<{
  readonly id: Container
  /** Tributary bit rate it is designed for, Mbit/s. */
  readonly rate: number
  readonly perTug2: number
  readonly perStm1: number
}> = [
  { id: 'VC-11', rate: 1.544, perTug2: 4, perStm1: 84 },
  { id: 'VC-12', rate: 2.048, perTug2: 3, perStm1: 63 },
  { id: 'VC-2', rate: 6.312, perTug2: 1, perStm1: 21 },
  { id: 'VC-3', rate: 34.368, perTug2: 1 / 7, perStm1: 3 },
]

export type Load = Readonly<Record<Container, number>>

export const EMPTY_LOAD: Load = { 'VC-11': 0, 'VC-12': 0, 'VC-2': 0, 'VC-3': 0 }

/** Smallest container whose tributary rate covers the demand. */
export function containerFor(mbps: number): Container | 'VC-4' | undefined {
  if (mbps <= 1.544) return 'VC-11'
  if (mbps <= 2.048) return 'VC-12'
  if (mbps <= 6.312) return 'VC-2'
  if (mbps <= 44.736) return 'VC-3'
  return mbps <= 139.264 ? 'VC-4' : undefined
}

export interface Packing {
  readonly tug2: Readonly<Record<'VC-11' | 'VC-12' | 'VC-2', number>>
  readonly tug2Total: number
  /** VC-3 sized slots, counting the ones opened up for TUG-2 traffic. */
  readonly vc3Slots: number
  readonly stm1: number
}

export function pack(load: Load): Packing {
  const tug2 = {
    'VC-11': Math.ceil(load['VC-11'] / 4),
    'VC-12': Math.ceil(load['VC-12'] / 3),
    'VC-2': load['VC-2'],
  }
  const tug2Total = tug2['VC-11'] + tug2['VC-12'] + tug2['VC-2']
  const vc3Slots = load['VC-3'] + Math.ceil(tug2Total / TUG2_PER_VC3)
  return {
    tug2,
    tug2Total,
    vc3Slots,
    stm1: Math.ceil(vc3Slots / VC3_PER_STM1),
  }
}

export function fits(load: Load, stm1: number): boolean {
  return pack(load).stm1 <= stm1
}

/** How many more containers of one kind fit without touching the rest. */
export function roomFor(kind: Container, load: Load, stm1: number): number {
  let extra = 0
  while (fits({ ...load, [kind]: load[kind] + extra + 1 }, stm1)) {
    extra += 1
  }
  return extra
}

/**
 * The part of a demand that fills the frames best, by tributary rate. `unique`
 * tells whether some other choice would carry just as much. With `vc3` only
 * mixes with that many VC-3 count.
 */
export function bestLoad(demand: Load, stm1: number, vc3?: number) {
  let best: Load = EMPTY_LOAD
  let unique = true
  const groups = stm1 * VC3_PER_STM1
  const last = vc3 ?? Math.min(demand['VC-3'], groups)
  for (let v3 = vc3 ?? 0; v3 <= last; v3 += 1) {
    const places = (groups - v3) * TUG2_PER_VC3
    for (let v2 = 0; v2 <= Math.min(demand['VC-2'], places); v2 += 1) {
      const small = places - v2
      const most = Math.min(small, Math.ceil(demand['VC-12'] / 3))
      for (let t = 0; t <= most; t += 1) {
        const load: Load = {
          'VC-11': Math.min(demand['VC-11'], (small - t) * 4),
          'VC-12': Math.min(demand['VC-12'], t * 3),
          'VC-2': v2,
          'VC-3': v3,
        }
        const gain = carriedMbps(load) - carriedMbps(best)
        if (gain > 1e-9) {
          best = load
          unique = true
        } else if (
          gain > -1e-9 &&
          CONTAINERS.some((c) => load[c.id] !== best[c.id])
        ) {
          unique = false
        }
      }
    }
  }
  return { load: best, unique }
}

export function addLoads(...loads: ReadonlyArray<Load>): Load {
  const sum = (kind: Container) => loads.reduce((s, l) => s + l[kind], 0)
  return {
    'VC-11': sum('VC-11'),
    'VC-12': sum('VC-12'),
    'VC-2': sum('VC-2'),
    'VC-3': sum('VC-3'),
  }
}

export function carriedMbps(load: Load): number {
  return CONTAINERS.reduce((s, c) => s + c.rate * load[c.id], 0)
}

export function utilisation(load: Load, stm1: number): number {
  return carriedMbps(load) / (stm1 * STM1_MBPS)
}

export interface Seat {
  readonly kind: Container | undefined
  /** Filled positions inside the TUG-2, out of `size`. */
  readonly filled: number
  readonly size: number
}

/** TUG-2 by TUG-2 plan: whole VC-3 first, then the small containers. */
export function seatPlan(load: Load, stm1: number): Array<Seat> {
  const seats: Array<Seat> = []
  for (let i = 0; i < load['VC-3'] * TUG2_PER_VC3; i += 1) {
    seats.push({ kind: 'VC-3', filled: 1, size: 1 })
  }
  for (let i = 0; i < load['VC-2']; i += 1) {
    seats.push({ kind: 'VC-2', filled: 1, size: 1 })
  }
  const small = [
    ['VC-12', 3],
    ['VC-11', 4],
  ] as const
  for (const [kind, size] of small) {
    for (let left = load[kind]; left > 0; left -= size) {
      seats.push({ kind, filled: Math.min(left, size), size })
    }
  }
  while (seats.length < stm1 * TUG2_PER_STM1) {
    seats.push({ kind: undefined, filled: 0, size: 1 })
  }
  return seats
}
