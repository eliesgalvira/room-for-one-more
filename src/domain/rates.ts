import type { Packet } from './policing.ts'

export interface RateSegment {
  readonly from: number
  readonly to: number
  readonly rate: number
}

/** Each packet's volume spread over the gap until the next packet starts. */
export function rateSegments(
  packets: ReadonlyArray<Packet>,
): Array<RateSegment> {
  return packets.slice(0, -1).map((p, i) => {
    const to = packets[i + 1]?.t ?? p.t
    return { from: p.t, to, rate: p.size / (to - p.t) }
  })
}

export function peakRate(packets: ReadonlyArray<Packet>): number {
  return Math.max(...rateSegments(packets).map((s) => s.rate))
}

export function meanRate(packets: ReadonlyArray<Packet>): number {
  const first = packets[0]?.t ?? 0
  const last = packets.at(-1)?.t ?? 0
  const volume = packets.slice(0, -1).reduce((sum, p) => sum + p.size, 0)
  return volume / (last - first)
}

export interface Flow {
  readonly peak: number
  readonly mean: number
}

export function multiplexingGain(flows: ReadonlyArray<Flow>): number {
  const peaks = flows.reduce((s, f) => s + f.peak, 0)
  const means = flows.reduce((s, f) => s + f.mean, 0)
  return peaks / means
}
