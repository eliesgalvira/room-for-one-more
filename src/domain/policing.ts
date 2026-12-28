const EPS = 1e-9

export type Verdict = 'regular' | 'tolerated' | 'discarded'

export interface BucketStep {
  readonly t: number
  /** Level and last conformance time stored when the packet arrives. */
  readonly before: { readonly level: number; readonly lct: number }
  /** Level the packet finds, after draining since the last accepted one. */
  readonly found: number
  readonly verdict: Verdict
  /** Level and last conformance time once the packet has been judged. */
  readonly level: number
  readonly lct: number
}

/** Continuous-state leaky bucket (GCRA) with increment I and tolerance L. */
export function leakyBucket(
  times: ReadonlyArray<number>,
  increment: number,
  limit: number,
): Array<BucketStep> {
  let level = 0
  let lct = times[0] ?? 0
  return times.map((t) => {
    const before = { level, lct }
    const found = level - (t - lct)
    const verdict: Verdict =
      found < -EPS
        ? 'regular'
        : found <= limit + EPS
          ? 'tolerated'
          : 'discarded'
    if (verdict !== 'discarded') {
      level = Math.max(0, found) + increment
      lct = t
    }
    return { t, before, found, verdict, level, lct }
  })
}

export function accepted(
  steps: ReadonlyArray<{ t: number; verdict: Verdict }>,
) {
  return steps.filter((s) => s.verdict !== 'discarded').map((s) => s.t)
}

/** Times at which the next packet would fall in each zone. */
export function nextArrival(steps: ReadonlyArray<BucketStep>, limit: number) {
  const last = steps.at(-1)
  if (last === undefined) {
    return { toleratedFrom: 0, regularAfter: 0 }
  }
  const empty = last.lct + last.level
  return { toleratedFrom: Math.max(last.t, empty - limit), regularAfter: empty }
}

/** Smallest tolerance that lets every packet through. */
export function toleranceForAll(
  times: ReadonlyArray<number>,
  increment: number,
): number {
  const all = leakyBucket(times, increment, Number.POSITIVE_INFINITY)
  return Math.max(0, ...all.map((s) => s.found))
}

export interface BucketParams {
  readonly increment: number
  readonly limit: number
}

/** Two buckets judged separately. A packet must pass both. */
export function dualBucket(
  times: ReadonlyArray<number>,
  peak: BucketParams,
  sustained: BucketParams,
) {
  const a = leakyBucket(times, peak.increment, peak.limit)
  const b = leakyBucket(times, sustained.increment, sustained.limit)
  return times.map((t, i) => ({
    t,
    peak: a[i]?.verdict ?? 'discarded',
    sustained: b[i]?.verdict ?? 'discarded',
    pass: a[i]?.verdict !== 'discarded' && b[i]?.verdict !== 'discarded',
  }))
}

export interface Packet {
  readonly t: number
  readonly size: number
}

export interface WindowStep extends Packet {
  readonly window: number
  /** Volume already charged to this window, including any debt carried in. */
  readonly used: number
  readonly debt: number
  readonly verdict: Verdict
}

/** Jumping window: volume above the quota is borrowed from the next window. */
export function jumpingWindow(
  packets: ReadonlyArray<Packet>,
  length: number,
  quota: number,
  tolerance: number,
): Array<WindowStep> {
  let window = 0
  let used = 0
  let debt = 0
  return packets.map(({ t, size }) => {
    const k = Math.floor((t + EPS) / length)
    while (window < k) {
      debt = Math.max(0, used - quota)
      used = debt
      window += 1
    }
    const total = used + size
    const verdict: Verdict =
      total <= quota + EPS
        ? 'regular'
        : total <= quota + tolerance + EPS
          ? 'tolerated'
          : 'discarded'
    const step = { t, size, window, used, debt, verdict }
    if (verdict !== 'discarded') {
      used = total
    }
    return step
  })
}

export interface TokenStep extends Packet {
  readonly tokens: number
  readonly left: number
  readonly pass: boolean
}

/** Token bucket: refills at `rate`, never holds more than `depth`. */
export function tokenBucket(
  packets: ReadonlyArray<Packet>,
  rate: number,
  depth: number,
): Array<TokenStep> {
  let tokens = depth
  let last = packets[0]?.t ?? 0
  return packets.map(({ t, size }) => {
    tokens = Math.min(depth, tokens + rate * (t - last))
    last = t
    const found = tokens
    const pass = size <= tokens + EPS
    if (pass) {
      tokens -= size
    }
    return { t, size, tokens: found, left: tokens, pass }
  })
}

export interface ShapedStep extends Packet {
  readonly leaves: number
  /** Tokens in the bucket just before it leaves, and just after. */
  readonly tokens: number
  readonly left: number
}

/**
 * Token bucket as a shaper: packets leave in order, each as soon as the bucket
 * holds enough. Undefined when a packet is larger than the bucket.
 */
export function shape(
  packets: ReadonlyArray<Packet>,
  rate: number,
  depth: number,
): Array<ShapedStep> | undefined {
  if (packets.some((p) => p.size > depth + EPS)) {
    return undefined
  }
  let left = depth
  let clock = packets[0]?.t ?? 0
  return packets.map(({ t, size }) => {
    const head = Math.max(t, clock)
    const ready = Math.min(depth, left + rate * (head - clock))
    const leaves = head + Math.max(0, (size - ready) / rate)
    const tokens = Math.max(ready, size)
    left = tokens - size
    clock = leaves
    return { t, size, leaves, tokens, left }
  })
}

export type FrameClass = 'committed' | 'marked' | 'dropped'

/** Committed and excess burst inside one measurement interval. */
export function burstClasses(
  sizes: ReadonlyArray<number>,
  committed: number,
  excess: number,
): Array<{ size: number; total: number; result: FrameClass }> {
  let total = 0
  return sizes.map((size) => {
    const next = total + size
    const result: FrameClass =
      next <= committed + EPS
        ? 'committed'
        : next <= committed + excess + EPS
          ? 'marked'
          : 'dropped'
    if (result !== 'dropped') {
      total = next
    }
    return { size, total, result }
  })
}
