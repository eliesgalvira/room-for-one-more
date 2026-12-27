const LIGHT = 3e8

export function splitterLossDb(ways: number): number {
  return 10 * Math.log10(ways)
}

export interface OpticalPath {
  readonly txDbm: number
  readonly km: number
  readonly dbPerKm: number
  /** 1 when nothing splits the power. */
  readonly ways: number
  readonly extraDb: number
}

export function receivedDbm(p: OpticalPath): number {
  return p.txDbm - splitterLossDb(p.ways) - p.km * p.dbPerKm - p.extraDb
}

/** Longest fibre that still delivers the receiver sensitivity. */
export function reachKm(p: Omit<OpticalPath, 'km'>, sensitivityDbm: number) {
  return (receivedDbm({ ...p, km: 0 }) - sensitivityDbm) / p.dbPerKm
}

/** Shannon limit in Gbit/s for a bandwidth in GHz. */
export function shannonGbps(ghz: number, snrDb: number): number {
  return ghz * Math.log2(1 + 10 ** (snrDb / 10))
}

/** Optical spectrum between two wavelengths, in GHz. */
export function spectrumGhz(shortNm: number, longNm: number): number {
  return LIGHT / shortNm - LIGHT / longNm
}

export interface GemPlan {
  readonly granularityMbps: number
  readonly gemPerUser: number
  readonly users: number
}

export function gemPlan(
  frameBytes: number,
  gems: number,
  userMbps: number,
): GemPlan {
  const granularityMbps = (frameBytes * 8) / 125 / gems
  const gemPerUser = Math.ceil(userMbps / granularityMbps - 1e-9)
  return {
    granularityMbps,
    gemPerUser,
    users: Math.floor(gems / gemPerUser),
  }
}

/** Bits a DMT tone can carry: 0 to 15, from its own SNR and a 9.8 dB gap. */
export function toneBits(snrDb: number, gapDb = 9.8): number {
  const bits = Math.floor(Math.log2(1 + 10 ** ((snrDb - gapDb) / 10)))
  return Math.max(0, Math.min(15, bits))
}

export const TONE_KHZ = 4.3125
export const DMT_BAUD = 4000
