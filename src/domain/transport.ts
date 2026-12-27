export interface LinkPath {
  readonly mbps: number
  readonly rttMs: number
  readonly segmentBytes: number
}

export function serialisationMs(p: LinkPath): number {
  return (p.segmentBytes * 8) / (p.mbps * 1000)
}

/** Share of time the sender keeps the link busy with a window of W segments. */
export function windowUtilisation(p: LinkPath, window: number): number {
  const one = serialisationMs(p)
  return Math.min(1, (window * one) / (p.rttMs + one))
}

export function windowToFill(p: LinkPath): number {
  const one = serialisationMs(p)
  return Math.ceil((p.rttMs + one) / one - 1e-9)
}

export type LossKind = 'duplicate ACKs' | 'timeout'

export interface CwndPoint {
  readonly round: number
  readonly cwnd: number
  readonly ssthresh: number
  readonly phase: 'slow start' | 'congestion avoidance'
  readonly loss: LossKind | undefined
}

/**
 * Reno, one point per round trip, window in segments. Each point is the state a
 * round starts with, so a loss shows in the next one.
 */
export function renoTrace(
  rounds: number,
  initialThreshold: number,
  losses: ReadonlyMap<number, LossKind>,
): Array<CwndPoint> {
  let cwnd = 1
  let ssthresh = initialThreshold
  return Array.from({ length: rounds }, (_, i): CwndPoint => {
    const round = i + 1
    const loss = losses.get(round)
    const point: CwndPoint = {
      round,
      cwnd,
      ssthresh,
      phase: cwnd < ssthresh ? 'slow start' : 'congestion avoidance',
      loss,
    }
    if (loss !== undefined) {
      ssthresh = Math.max(2, Math.floor(cwnd / 2))
      cwnd = loss === 'timeout' ? 1 : ssthresh
    } else {
      cwnd = cwnd < ssthresh ? Math.min(cwnd * 2, ssthresh) : cwnd + 1
    }
    return point
  })
}

/** Cumulative acknowledgement after each arrival. */
export function cumulativeAcks(
  arrivals: ReadonlyArray<number>,
  first = 1,
): Array<number> {
  const seen = new Set<number>()
  let expected = first
  return arrivals.map((segment) => {
    seen.add(segment)
    while (seen.has(expected)) {
      expected += 1
    }
    return expected
  })
}
