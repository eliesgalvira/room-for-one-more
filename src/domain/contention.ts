export interface BianchiParams {
  readonly payloadBits: number
  readonly headerBits: number
  readonly ackBits: number
  readonly rtsBits: number
  readonly ctsBits: number
  readonly mbps: number
  readonly slot: number
  readonly sifs: number
  readonly difs: number
  readonly propagation: number
}

/** The slow frequency-hopping set used in the original analysis. */
export const CLASSIC: BianchiParams = {
  payloadBits: 8184,
  headerBits: 272 + 128,
  ackBits: 112 + 128,
  rtsBits: 160 + 128,
  ctsBits: 112 + 128,
  mbps: 1,
  slot: 50,
  sifs: 28,
  difs: 128,
  propagation: 1,
}

/** Transmission probability per slot given the conditional collision rate. */
export function tauOf(p: number, w: number, m: number): number {
  let sum = 0
  for (let i = 0; i < m; i += 1) {
    sum += (2 * p) ** i
  }
  return 2 / (1 + w + p * w * sum)
}

export function solveTau(n: number, w: number, m: number) {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 60; i += 1) {
    const mid = (lo + hi) / 2
    const p = 1 - (1 - mid) ** (n - 1)
    if (tauOf(p, w, m) > mid) {
      lo = mid
    } else {
      hi = mid
    }
  }
  const tau = (lo + hi) / 2
  return { tau, p: 1 - (1 - tau) ** (n - 1) }
}

export function durations(b: BianchiParams, rts: boolean) {
  const us = (bits: number) => bits / b.mbps
  const data = us(b.headerBits + b.payloadBits)
  const ack = us(b.ackBits)
  const basic = data + b.sifs + b.propagation + ack + b.difs + b.propagation
  if (!rts) {
    return { success: basic, collision: data + b.difs + b.propagation }
  }
  const reserve = us(b.rtsBits) + us(b.ctsBits) + 2 * (b.sifs + b.propagation)
  return {
    success: reserve + basic,
    collision: us(b.rtsBits) + b.difs + b.propagation,
  }
}

export function saturation(
  tau: number,
  n: number,
  b: BianchiParams,
  rts: boolean,
  errorRate = 0,
) {
  const anyone = 1 - (1 - tau) ** n
  const success = (n * tau * (1 - tau) ** (n - 1)) / anyone
  const { success: ts, collision: tc } = durations(b, rts)
  const idle = (1 - anyone) * b.slot
  const useful = anyone * success * (1 - errorRate)
  const good = useful * ts
  // A spoiled data frame ends without ACK. With RTS/CTS the reservation is lost
  // too, so it costs a whole exchange.
  const spoiled = anyone * success * errorRate * (rts ? ts : tc)
  const wasted = spoiled + anyone * (1 - success) * tc
  const slot = idle + good + wasted
  return {
    anyone,
    success,
    throughput: (useful * b.payloadBits) / b.mbps / slot,
    idleShare: idle / slot,
    collisionShare: wasted / slot,
  }
}

export function bianchi(
  n: number,
  w: number,
  m: number,
  rts: boolean,
  errorRate = 0,
  b: BianchiParams = CLASSIC,
) {
  const { tau, p } = solveTau(n, w, m)
  return { tau, p, ...saturation(tau, n, b, rts, errorRate) }
}

export function jain(shares: ReadonlyArray<number>): number {
  const sum = shares.reduce((a, b) => a + b, 0)
  const squares = shares.reduce((a, b) => a + b * b, 0)
  return squares === 0 ? 1 : sum ** 2 / (shares.length * squares)
}

/** Jain index of every window of `size` consecutive transmissions. */
export function slidingJain(
  sequence: string,
  hosts: ReadonlyArray<string>,
  size: number,
) {
  const letters = [...sequence]
  return Array.from(
    { length: Math.max(0, letters.length - size + 1) },
    (_, i) => {
      const window = letters.slice(i, i + size)
      const counts = hosts.map((h) => window.filter((l) => l === h).length)
      return { window: window.join(''), counts, index: jain(counts) }
    },
  )
}
