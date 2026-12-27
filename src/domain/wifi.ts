export type Standard = '11b' | '11g' | '11a'

export interface Timing {
  readonly difs: number
  readonly sifs: number
  readonly slot: number
  readonly cwMin: number
}

export const TIMING: Readonly<Record<Standard, Timing>> = {
  '11b': { difs: 50, sifs: 10, slot: 20, cwMin: 31 },
  '11g': { difs: 28, sifs: 10, slot: 9, cwMin: 15 },
  '11a': { difs: 34, sifs: 16, slot: 9, cwMin: 15 },
}

export const MAC_BYTES = 28
export const LLC_BYTES = 8
export const ACK_BYTES = 14
export const CTS_BYTES = 14
export const RTS_BYTES = 20

export interface Phy {
  readonly kind:
    | 'dsss-short'
    | 'dsss-long'
    | 'ofdm-g'
    | 'ofdm-a'
    | 'ofdm-compat'
  readonly mbps: number
}

const PREAMBLE_US: Readonly<Record<Phy['kind'], number>> = {
  'dsss-short': 96,
  'dsss-long': 192,
  /** 16 preamble + 4 signal + 6 signal extension. */
  'ofdm-g': 26,
  'ofdm-a': 20,
  /** 72 bits at 1 Mbit/s + 48 at 2 Mbit/s + 18 µs of OFDM overhead. */
  'ofdm-compat': 114,
}

export function preambleUs(kind: Phy['kind']): number {
  return PREAMBLE_US[kind]
}

export function isOfdm(phy: Phy): boolean {
  return phy.kind.startsWith('ofdm')
}

/** Data bits in one 4 µs OFDM symbol. */
export function bitsPerSymbol(mbps: number): number {
  return mbps * 4
}

export function symbols(bytes: number, mbps: number): number {
  return Math.ceil((22 + 8 * bytes) / bitsPerSymbol(mbps) - 1e-9)
}

/** Air time of one PPDU carrying `bytes` of MAC frame. */
export function frameUs(bytes: number, phy: Phy): number {
  return (
    preambleUs(phy.kind) +
    (isOfdm(phy) ? symbols(bytes, phy.mbps) * 4 : (bytes * 8) / phy.mbps)
  )
}

export function meanBackoffUs(t: Timing): number {
  return (t.cwMin / 2) * t.slot
}

export interface Exchange {
  /** Payload handed to LLC, i.e. the IP datagram. */
  readonly payload: number
  readonly data: Phy
  readonly control: Phy
  readonly ack: Phy
  readonly timing: Timing
  readonly rts?: boolean
}

export interface Piece {
  readonly kind: 'DIFS' | 'backoff' | 'RTS' | 'CTS' | 'SIFS' | 'DATA' | 'ACK'
  readonly us: number
}

export function dataBytes(payload: number): number {
  return payload + MAC_BYTES + LLC_BYTES
}

export function totalUs(pieces: ReadonlyArray<Piece>): number {
  return pieces.reduce((s, p) => s + p.us, 0)
}

function contention(t: Timing): Array<Piece> {
  return [
    { kind: 'DIFS', us: t.difs },
    { kind: 'backoff', us: meanBackoffUs(t) },
  ]
}

function reservation(x: Exchange): Array<Piece> {
  if (x.rts !== true) {
    return []
  }
  const sifs: Piece = { kind: 'SIFS', us: x.timing.sifs }
  return [
    { kind: 'RTS', us: frameUs(RTS_BYTES, x.control) },
    sifs,
    { kind: 'CTS', us: frameUs(CTS_BYTES, x.control) },
    sifs,
  ]
}

function dataAck(x: Exchange, macBytes: number): Array<Piece> {
  return [
    { kind: 'DATA', us: frameUs(macBytes, x.data) },
    { kind: 'SIFS', us: x.timing.sifs },
    { kind: 'ACK', us: frameUs(ACK_BYTES, x.ack) },
  ]
}

/** One frame with its share of contention. */
export function exchange(x: Exchange): Array<Piece> {
  return [
    ...contention(x.timing),
    ...reservation(x),
    ...dataAck(x, dataBytes(x.payload)),
  ]
}

/** Throughput above LLC, Mbit/s. */
export function throughput(payloadBytes: number, us: number): number {
  return (payloadBytes * 8) / us
}

/**
 * Frames that fit in a TXOP: the limit covers DATA to the last ACK. A frame
 * longer than the limit still goes out, alone.
 */
export function txopFrames(x: Exchange, limitUs: number): number {
  const one = totalUs(dataAck(x, dataBytes(x.payload)))
  return Math.max(
    1,
    Math.floor((limitUs + x.timing.sifs + 1e-9) / (one + x.timing.sifs)),
  )
}

export function txopExchange(x: Exchange, frames: number): Array<Piece> {
  const one = dataAck(x, dataBytes(x.payload))
  return [
    ...contention(x.timing),
    ...reservation(x),
    ...Array.from(
      { length: frames },
      (_, i): Array<Piece> =>
        i === 0 ? one : [{ kind: 'SIFS', us: x.timing.sifs }, ...one],
    ).flat(),
  ]
}

export const AMSDU_SUBHEADER = 14
export const AMSDU_MAX = 7935

/**
 * A-MSDU body: subheader + payload, each padded to 4 bytes but the last. LLC is
 * counted once for the batch, as the exam problems do; 802.11 repeats it.
 */
export function amsduBytes(payload: number, count: number): number {
  const sub = AMSDU_SUBHEADER + payload
  return (count - 1) * Math.ceil(sub / 4) * 4 + sub
}

export function amsduCount(payload: number, limit = AMSDU_MAX): number {
  let n = 1
  while (amsduBytes(payload, n + 1) <= limit) {
    n += 1
  }
  return n
}

export function amsduExchange(x: Exchange, count: number): Array<Piece> {
  return [
    ...contention(x.timing),
    ...reservation(x),
    ...dataAck(x, dataBytes(amsduBytes(x.payload, count))),
  ]
}
