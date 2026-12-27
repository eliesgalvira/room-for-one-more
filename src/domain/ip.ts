export function parseIp(text: string): number | undefined {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text.trim())
  if (match === null) {
    return undefined
  }
  const octets = match.slice(1).map(Number)
  return octets.some((o) => o > 255)
    ? undefined
    : octets.reduce((acc, o) => acc * 256 + o, 0)
}

export function formatIp(value: number): string {
  return [24, 16, 8, 0].map((s) => String((value >>> s) & 255)).join('.')
}

export interface Prefix {
  readonly network: number
  readonly length: number
}

export function maskOf(length: number): number {
  return length === 0 ? 0 : (0xffffffff << (32 - length)) >>> 0
}

export function networkOf(ip: number, length: number): number {
  return (ip & maskOf(length)) >>> 0
}

export function parsePrefix(text: string): Prefix | undefined {
  const [address = '', bits = ''] = text.trim().split('/')
  const ip = parseIp(address)
  if (ip === undefined || !/^\d{1,2}$/.test(bits) || Number(bits) > 32) {
    return undefined
  }
  return { network: networkOf(ip, Number(bits)), length: Number(bits) }
}

export function formatPrefix(p: Prefix): string {
  return `${formatIp(p.network)}/${String(p.length)}`
}

export function describe(p: Prefix) {
  const size = 2 ** (32 - p.length)
  const last = p.network + size - 1
  return {
    size,
    hosts: p.length >= 31 ? size : size - 2,
    mask: formatIp(maskOf(p.length)),
    broadcast: last,
    first: p.length >= 31 ? p.network : p.network + 1,
    last: p.length >= 31 ? last : last - 1,
  }
}

export function contains(p: Prefix, ip: number): boolean {
  return networkOf(ip, p.length) === p.network
}

/** Shortest prefix that leaves room for the hosts, network and broadcast. */
export function lengthForHosts(hosts: number): number {
  return 32 - Math.ceil(Math.log2(hosts + 2))
}

/** Largest request first, each block aligned to its own size. */
export function allocate(
  base: Prefix,
  requests: ReadonlyArray<{ readonly name: string; readonly hosts: number }>,
) {
  let cursor = base.network
  const end = base.network + 2 ** (32 - base.length)
  return [...requests]
    .sort((a, b) => b.hosts - a.hosts)
    .map((r) => {
      const length = lengthForHosts(r.hosts)
      const size = 2 ** (32 - length)
      if (cursor + size > end) {
        return { ...r, prefix: undefined }
      }
      const prefix: Prefix = { network: cursor, length }
      cursor += size
      return { ...r, prefix }
    })
}

export interface Route {
  readonly prefix: Prefix
  readonly via: string | undefined
  readonly dev: string
}

/** Longest matching prefix, or nothing when no route covers the address. */
export function lookup(
  routes: ReadonlyArray<Route>,
  ip: number,
): Route | undefined {
  return routes
    .filter((r) => contains(r.prefix, ip))
    .reduce<
      Route | undefined
    >((best, r) => (best === undefined || r.prefix.length > best.prefix.length ? r : best), undefined)
}

export function expandV6(text: string): Array<number> | undefined {
  const halves = text.trim().toLowerCase().split('::')
  if (halves.length > 2) {
    return undefined
  }
  const parse = (half: string) => (half === '' ? [] : half.split(':'))
  const head = parse(halves[0] ?? '')
  const tail = parse(halves[1] ?? '')
  const missing = 8 - head.length - tail.length
  if (halves.length === 1 ? missing !== 0 : missing < 1) {
    return undefined
  }
  const groups = [...head, ...Array<string>(missing).fill('0'), ...tail]
  return groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))
    ? groups.map((g) => Number.parseInt(g, 16))
    : undefined
}

/** Leftmost longest run of two or more zero groups becomes `::`. */
export function compressV6(groups: ReadonlyArray<number>): string {
  let best = { start: -1, length: 1 }
  let start = 0
  groups.forEach((g, i) => {
    if (g !== 0) {
      start = i + 1
    } else if (i - start + 1 > best.length) {
      best = { start, length: i - start + 1 }
    }
  })
  const hex = (part: ReadonlyArray<number>) =>
    part.map((g) => g.toString(16)).join(':')
  return best.start < 0
    ? hex(groups)
    : `${hex(groups.slice(0, best.start))}::${hex(groups.slice(best.start + best.length))}`
}

/** Modified EUI-64: split the MAC, insert ff:fe, flip the U/L bit. */
export function eui64(mac: string): Array<number> | undefined {
  if (!/^[\da-f]{2}(:[\da-f]{2}){5}$/i.test(mac)) {
    return undefined
  }
  const bytes = mac.split(':').map((b) => Number.parseInt(b, 16))
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0] = bytes
  return [((a ^ 2) << 8) | b, (c << 8) | 0xff, 0xfe00 | d, (e << 8) | f]
}
