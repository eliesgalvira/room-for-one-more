export interface DcfStation {
  readonly id: string
  readonly arrivals: ReadonlyArray<number>
  /** Backoff draws in µs, used in order. */
  readonly backoffs: ReadonlyArray<number>
}

export interface DcfTiming {
  readonly difs: number
  readonly sifs: number
  readonly data: number
  readonly ack: number
}

export interface DcfBusy {
  readonly kind: 'success' | 'collision'
  readonly stations: ReadonlyArray<string>
  readonly from: number
  readonly to: number
  /** Countdown left at each waiting station when this began. */
  readonly frozen: ReadonlyArray<{ id: string; left: number }>
}

export interface DcfDraw {
  readonly id: string
  readonly at: number
  readonly value: number
  readonly why: 'busy' | 'collision' | 'next frame'
}

interface Contender {
  readonly station: DcfStation
  next: number
  draws: number
  /** Undefined while the station has nothing to send. */
  counter: number | undefined
  since: number
  fresh: boolean
}

/** Thrown when a run collides more often than there are draws for. */
export class OutOfDraws extends Error {}

/**
 * Distributed coordination, frame by frame. A frame that finds the channel idle
 * for DIFS goes out at once; every other frame waits a backoff that freezes
 * while the channel is busy.
 */
export function simulateDcf(
  stations: ReadonlyArray<DcfStation>,
  timing: DcfTiming,
) {
  const all = stations.map(
    (station): Contender => ({
      station,
      next: 0,
      draws: 0,
      counter: undefined,
      since: 0,
      fresh: false,
    }),
  )
  const busy: Array<DcfBusy> = []
  const draws: Array<DcfDraw> = []
  let idleFrom = 0

  const draw = (c: Contender, at: number, why: DcfDraw['why']) => {
    const value = c.station.backoffs[c.draws]
    if (value === undefined) {
      throw new OutOfDraws(c.station.id)
    }
    c.draws += 1
    c.counter = value
    c.since = at
    c.fresh = false
    draws.push({ id: c.station.id, at, value, why })
  }

  const startOf = (c: Contender) =>
    Math.max(idleFrom, c.since) + timing.difs + (c.counter ?? 0)

  for (;;) {
    for (const c of all) {
      const arrival = c.station.arrivals[c.next]
      if (c.counter === undefined && arrival !== undefined) {
        c.counter = 0
        c.since = arrival
        c.fresh = true
      }
    }
    const waiting = all.filter((c) => c.counter !== undefined)
    if (waiting.length === 0) {
      break
    }
    const from = Math.min(...waiting.map(startOf))
    const senders = waiting.filter((c) => startOf(c) <= from + 1e-9)
    const collided = senders.length > 1
    const to = from + timing.data + (collided ? 0 : timing.sifs + timing.ack)

    for (const c of waiting) {
      if (senders.includes(c) || c.since >= to) {
        continue
      }
      if (c.fresh) {
        draw(c, Math.max(c.since, from), 'busy')
      } else {
        const counted = from - (Math.max(idleFrom, c.since) + timing.difs)
        c.counter = (c.counter ?? 0) - Math.max(0, counted)
      }
    }
    busy.push({
      kind: collided ? 'collision' : 'success',
      stations: senders.map((c) => c.station.id),
      from,
      to,
      frozen: waiting
        .filter((c) => !senders.includes(c) && c.since < to)
        .map((c) => ({ id: c.station.id, left: c.counter ?? 0 })),
    })
    idleFrom = to
    for (const c of senders) {
      if (collided) {
        draw(c, to, 'collision')
        continue
      }
      c.next += 1
      c.counter = undefined
      const arrival = c.station.arrivals[c.next]
      if (arrival !== undefined && arrival < to) {
        draw(c, to, 'next frame')
      }
    }
  }
  return { busy, draws, end: idleFrom }
}
