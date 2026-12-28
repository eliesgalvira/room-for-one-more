import { describe, expect, it } from 'vitest'
import {
  gemPlan,
  reachKm,
  receivedDbm,
  shannonGbps,
  spectrumGhz,
} from './access.ts'
import {
  CLASSIC,
  bianchi,
  jain,
  saturation,
  slidingJain,
} from './contention.ts'
import { OutOfDraws, simulateDcf } from './dcf.ts'
import { minimumFrameBits, spanningTree, switchFrame } from './ethernet.ts'
import { linkLoads, maxMinFair, ringFairness, ringPath } from './fair.ts'
import {
  allocate,
  compressV6,
  eui64,
  expandV6,
  formatIp,
  formatPrefix,
  lookup,
  parseIp,
  parsePrefix,
} from './ip.ts'
import {
  accepted,
  dualBucket,
  jumpingWindow,
  leakyBucket,
  nextArrival,
  shape,
  toleranceForAll,
} from './policing.ts'
import { bestLoad, pack, roomFor, utilisation } from './sdh.ts'
import type { Load } from './sdh.ts'
import { cumulativeAcks, renoTrace } from './transport.ts'
import {
  TIMING,
  amsduCount,
  amsduExchange,
  exchange,
  throughput,
  totalUs,
  txopExchange,
  txopFrames,
} from './wifi.ts'
import type { Exchange, Phy } from './wifi.ts'

// Every expected value here was worked out by hand.

const load = (a: number, b: number, c: number, d: number): Load => ({
  'VC-11': a,
  'VC-12': b,
  'VC-2': c,
  'VC-3': d,
})

describe('leaky bucket', () => {
  it.each([
    [[0, 3, 4, 9, 10], 5, 1, [0, 4, 9]],
    [[0, 2, 4, 6, 20], 6, 7, [0, 2, 6, 20]],
    [[0, 0.5, 1.4, 2], 0.8, 0.2, [0, 1.4, 2]],
  ])('accepts the conforming packets of %j', (times, i, l, expected) => {
    expect(accepted(leakyBucket(times, i, l))).toEqual(expected)
  })

  it('stores what the last accepted packet left', () => {
    const steps = leakyBucket([2, 4, 5, 13], 4, 1)
    expect(
      steps.map((s) => [s.before.level, s.before.lct, s.found, s.verdict]),
    ).toEqual([
      [0, 2, 0, 'tolerated'],
      [4, 2, 2, 'discarded'],
      [4, 2, 1, 'tolerated'],
      [5, 5, -3, 'regular'],
    ])
  })

  it('keeps the memory of two buckets apart', () => {
    const steps = dualBucket(
      [0, 2, 3, 8],
      { increment: 3, limit: 0 },
      { increment: 5, limit: 4 },
    )
    // The packet at 2 fails the first bucket and still fills the second.
    expect(steps.map((s) => s.peak)).toEqual([
      'tolerated',
      'discarded',
      'tolerated',
      'regular',
    ])
    expect(steps.filter((s) => s.pass).map((s) => s.t)).toEqual([0, 8])
  })

  it('locates the zones of the next arrival', () => {
    expect(nextArrival(leakyBucket([0, 3, 4, 9, 10], 5, 1), 1)).toEqual({
      toleratedFrom: 14,
      regularAfter: 15,
    })
  })

  it('finds the tolerance that passes everyone', () => {
    const times = [0, 2, 3, 12]
    expect(toleranceForAll(times, 4)).toBe(5)
    expect(accepted(leakyBucket(times, 4, 5))).toEqual(times)
    expect(accepted(leakyBucket(times, 4, 4.9))).not.toEqual(times)
  })
})

it('charges a window excess to the next window', () => {
  const steps = jumpingWindow(
    [
      { t: 0, size: 200 },
      { t: 5, size: 150 },
      { t: 12, size: 100 },
      { t: 22, size: 250 },
      { t: 45, size: 300 },
    ],
    20,
    300,
    100,
  )
  expect(steps.map((s) => s.verdict)).toEqual([
    'regular',
    'tolerated',
    'discarded',
    'regular',
    'regular',
  ])
  expect(steps.map((s) => s.debt)).toEqual([0, 0, 0, 50, 0])
})

it('makes a packet wait for tokens, and the next one behind it', () => {
  const packets = [
    { t: 0, size: 1000 },
    { t: 1, size: 1000 },
    { t: 2, size: 500 },
  ]
  expect(shape(packets, 250, 1500)?.map((s) => s.leaves)).toEqual([0, 2, 4])
  expect(shape(packets, 250, 900)).toBeUndefined()
})

describe('fair shares', () => {
  it('gives an unrestricted flow what the bottleneck leaves', () => {
    const { rates } = maxMinFair(
      [
        { id: 'a', capacity: 6 },
        { id: 'b', capacity: 4 },
        { id: 'c', capacity: 20 },
      ],
      [
        { id: '1', links: ['a'] },
        { id: '2', links: ['a', 'b'] },
        { id: '3', links: ['b', 'c'] },
        { id: '4', links: ['c'] },
      ],
    )
    expect(['1', '2', '3', '4'].map((f) => rates.get(f))).toEqual([4, 2, 2, 18])
  })

  it('splits by weight', () => {
    const { rates } = maxMinFair(
      [
        { id: 'a', capacity: 90 },
        { id: 'b', capacity: 40 },
      ],
      [
        { id: 'x', links: ['a'], weight: 1 },
        { id: 'y', links: ['a', 'b'], weight: 2 },
        { id: 'z', links: ['b'], weight: 2 },
      ],
    )
    expect(['x', 'y', 'z'].map((f) => rates.get(f))).toEqual([70, 20, 20])
  })

  it('wraps round the other ring at a cut', () => {
    const near = { id: 'n', from: 0, to: 1, direction: 'cw' } as const
    const far = { id: 'f', from: 3, to: 1, direction: 'cw' } as const
    expect(ringPath(far, 4)).toEqual([3, 0, 1])
    expect(ringPath(far, 4, 0)).toEqual([3, 0, 3, 2, 1])
    expect(ringPath(far, 4, 0, 'reroute')).toEqual([3, 2, 1])
    const { rates, paths } = ringFairness(4, 10, [near, far], 0)
    expect([rates.get('n'), rates.get('f')]).toEqual([5, 5])
    expect(Object.fromEntries(linkLoads(paths, [2, 5]))).toEqual({
      '0>3': 7,
      '3>2': 7,
      '2>1': 7,
      '3>0': 5,
    })
  })
})

describe('SDH', () => {
  it('counts free places without mixing inside a TUG-2', () => {
    expect(roomFor('VC-12', load(5, 4, 6, 1), 1)).toBe(14)
    expect(roomFor('VC-12', load(0, 10, 3, 4), 2)).toBe(23)
  })
  it('dimensions and measures utilisation', () => {
    const demand = load(8, 9, 5, 2)
    expect(pack(demand).stm1).toBe(2)
    expect(utilisation(demand, 2) * 100).toBeCloseTo(42.14, 2)
  })
  it('drops the VC-3 when small circuits fill its places better', () => {
    expect(bestLoad(load(4, 3, 20, 1), 1)).toEqual({
      load: load(4, 0, 20, 0),
      unique: true,
    })
    expect(bestLoad(load(4, 3, 20, 1), 1, 1).load).toEqual(load(0, 0, 14, 1))
  })
})

describe('optical access', () => {
  it('runs from transmit power to user rate', () => {
    expect(
      receivedDbm({ txDbm: 4, km: 12, dbPerKm: 0.25, ways: 32, extraDb: 2 }),
    ).toBeCloseTo(-16.05, 2)
    expect(shannonGbps(40, 20)).toBeCloseTo(266.33, 2)
  })
  it('finds the reach and the channel width', () => {
    expect(
      reachKm({ txDbm: 4, ways: 8, dbPerKm: 0.25, extraDb: 2 }, -24),
    ).toBeCloseTo(67.88, 2)
    expect(spectrumGhz(1000, 1500)).toBeCloseTo(100_000, 6)
  })
  it('rounds users up to whole GEM ports', () => {
    const plan = gemPlan(40_000, 100, 60)
    expect(plan.granularityMbps).toBeCloseTo(25.6, 6)
    expect(plan).toMatchObject({ gemPerUser: 3, users: 33 })
  })
})

const b = (mbps: number): Phy => ({ kind: 'dsss-short', mbps })
const g = (mbps: number): Phy => ({ kind: 'ofdm-g', mbps })

describe('Wi-Fi air time', () => {
  const pure = (payload: number, rate: number, rts = false): Exchange => ({
    payload,
    data: g(rate),
    ack: g(rate),
    control: g(6),
    timing: TIMING['11g'],
    rts,
  })
  const mixed = (payload: number, phy: Phy): Exchange => ({
    payload,
    data: phy,
    ack: phy,
    control: b(2),
    timing: TIMING['11b'],
  })

  it('times single exchanges', () => {
    expect(totalUs(exchange(pure(500, 54)))).toBeCloseTo(241.5, 6)
    expect(totalUs(exchange(pure(500, 54, true)))).toBeCloseTo(369.5, 6)
    expect(totalUs(exchange(mixed(700, g(24))))).toBeCloseTo(678, 6)
    expect(totalUs(exchange(mixed(700, b(11))))).toBeCloseTo(1107.45, 2)
    expect(
      totalUs(exchange(mixed(700, { kind: 'ofdm-compat', mbps: 24 }))),
    ).toBeCloseTo(854, 6)
    expect(throughput(500, 241.5)).toBeCloseTo(16.56, 2)
  })

  it('fills a TXOP, with one frame at least', () => {
    const fast = mixed(700, g(24))
    const slow = mixed(700, b(11))
    expect(txopFrames(fast, 3000)).toBe(9)
    expect(txopFrames(slow, 3000)).toBe(3)
    expect(txopFrames(slow, 500)).toBe(1)
    expect(totalUs(txopExchange(fast, 9))).toBeCloseTo(3302, 6)
    expect(totalUs(txopExchange(slow, 3))).toBeCloseTo(2622.36, 2)
  })

  it('fills an A-MSDU', () => {
    expect(amsduCount(700)).toBe(11)
    expect(totalUs(amsduExchange(pure(700, 54), 11))).toBeCloseTo(1337.5, 6)
  })
})

describe('DCF', () => {
  const timing = { difs: 40, sifs: 10, data: 100, ack: 30 }
  it('collides and redraws', () => {
    const { busy, end } = simulateDcf(
      [
        { id: 'a', arrivals: [0], backoffs: [] },
        { id: 'b', arrivals: [60], backoffs: [60, 20] },
        { id: 'c', arrivals: [90], backoffs: [60, 40] },
      ],
      timing,
    )
    expect(busy.map((x) => [x.kind, x.from])).toEqual([
      ['success', 40],
      ['collision', 280],
      ['success', 440],
      ['success', 640],
    ])
    expect(end).toBe(780)
  })
  it('freezes a counter while another station sends', () => {
    const { busy, end } = simulateDcf(
      [
        { id: 'a', arrivals: [0, 10], backoffs: [40] },
        { id: 'b', arrivals: [20], backoffs: [80] },
      ],
      timing,
    )
    expect(busy[1]?.frozen).toEqual([{ id: 'b', left: 40 }])
    expect(end).toBe(620)
  })
  it('says when the draws run out', () => {
    const twins = ['b', 'c'].map((id) => ({
      id,
      arrivals: [50],
      backoffs: [20, 20],
    }))
    expect(() =>
      simulateDcf([{ id: 'a', arrivals: [0], backoffs: [] }, ...twins], timing),
    ).toThrow(OutOfDraws)
  })
})

describe('shared channel', () => {
  const at = (n: number, w: number, rts: boolean, errors = 0) =>
    bianchi(n, w, 3, rts, errors).throughput
  it('keeps RTS/CTS flat while basic access falls', () => {
    expect(at(5, 32, false) - at(50, 32, false)).toBeGreaterThan(0.1)
    expect(at(50, 32, true)).toBeGreaterThan(0.8)
    expect(at(5, 32, true)).toBeCloseTo(at(50, 32, true), 1)
  })
  it('gains from more stations when the window is too large', () => {
    expect(at(10, 1024, false)).toBeGreaterThan(at(2, 1024, false))
  })
  it('charges a spoiled frame like a collision', () => {
    // One lone station: slots are idle, good or spoiled.
    const { throughput: s } = saturation(0.5, 1, CLASSIC, false, 0.5)
    const good = 8584 + 28 + 1 + 240 + 128 + 1
    const bad = 8584 + 128 + 1
    expect(s).toBeCloseTo(
      (0.25 * 8184) / (0.5 * 50 + 0.25 * good + 0.25 * bad),
      9,
    )
    expect(at(10, 32, true, 0.2)).toBeLessThan(at(10, 32, true))
  })
  it('scores fairness per window', () => {
    expect(jain([3, 0, 0])).toBeCloseTo(1 / 3, 9)
    expect(
      slidingJain('AABCAB', ['A', 'B', 'C'], 3).map((w) =>
        Number(w.index.toFixed(3)),
      ),
    ).toEqual([0.6, 1, 1, 1])
    expect(slidingJain('AB', ['A', 'B', 'C'], 3)).toEqual([])
  })
})

describe('Ethernet', () => {
  it('learns sources and floods unknown destinations', () => {
    const first = switchFrame([], 4, { src: 'A', dst: 'B', port: 1 })
    expect(first.action).toEqual({ kind: 'flood', ports: [2, 3, 4] })
    const reply = switchFrame(first.table, 4, { src: 'B', dst: 'A', port: 3 })
    expect(reply.action).toEqual({ kind: 'forward', port: 1 })
  })
  it('blocks exactly one port of a triangle', () => {
    const { roots, roles } = spanningTree(
      [10, 20, 30],
      [
        { id: 'a', ends: [10, 20], cost: 4 },
        { id: 'b', ends: [10, 30], cost: 4 },
        { id: 'c', ends: [20, 30], cost: 4 },
      ],
    )
    expect(roots).toEqual([10])
    expect(roles.get('c')).toEqual(
      new Map([
        [20, 'designated'],
        [30, 'blocked'],
      ]),
    )
  })
  it('elects a root in every part of a split network', () => {
    const { roots, roles } = spanningTree(
      [1, 2, 3, 4],
      [
        { id: '2-3', ends: [2, 3], cost: 4 },
        { id: '2-4', ends: [2, 4], cost: 4 },
        { id: '3-4', ends: [3, 4], cost: 4 },
      ],
    )
    expect(roots).toEqual([1, 2])
    const shut = [...roles].filter(([, r]) =>
      [...r.values()].includes('blocked'),
    )
    expect(shut.map(([id]) => id)).toEqual(['3-4'])
  })
  it('ties frame length to the collision round trip', () => {
    expect(minimumFrameBits(100, 400)).toBe(400)
  })
})

describe('IP', () => {
  const p = (text: string) => {
    const prefix = parsePrefix(text)
    if (prefix === undefined) throw new Error(text)
    return prefix
  }
  it('chooses the longest match', () => {
    const routes = [
      { prefix: p('0.0.0.0/0'), via: '10.0.0.1', dev: 'eth0' },
      { prefix: p('192.168.0.0/16'), via: '10.0.0.2', dev: 'eth0' },
      { prefix: p('192.168.7.0/24'), via: undefined, dev: 'eth1' },
    ]
    const to = (ip: string) => lookup(routes, parseIp(ip) ?? 0)?.dev
    expect(to('192.168.7.9')).toBe('eth1')
    expect(lookup(routes, parseIp('192.168.8.9') ?? 0)?.via).toBe('10.0.0.2')
    expect(lookup(routes, parseIp('200.1.1.1') ?? 0)?.via).toBe('10.0.0.1')
    expect(formatIp(4294967295)).toBe('255.255.255.255')
  })
  it('allocates largest first', () => {
    const plan = allocate(p('192.168.40.0/24'), [
      { name: 'lab', hosts: 20 },
      { name: 'office', hosts: 100 },
      { name: 'link', hosts: 2 },
    ])
    expect(
      plan.map((r) =>
        r.prefix === undefined ? 'none' : formatPrefix(r.prefix),
      ),
    ).toEqual(['192.168.40.0/25', '192.168.40.128/27', '192.168.40.160/30'])
  })
  it('writes IPv6 the canonical way', () => {
    const c = (t: string) => compressV6(expandV6(t) ?? [])
    expect(c('2001:0db8:0000:0000:0001:0000:0000:0001')).toBe(
      '2001:db8::1:0:0:1',
    )
    expect(c('2001:db8:0:1:1:1:1:1')).toBe('2001:db8:0:1:1:1:1:1')
    expect(c('::')).toBe('::')
    expect(c('fe80:0:0:0:0:0:0:1')).toBe('fe80::1')
    expect(
      compressV6([0xfe80, 0, 0, 0, ...(eui64('52:54:00:12:34:56') ?? [])]),
    ).toBe('fe80::5054:ff:fe12:3456')
  })
  it('refuses a MAC that is not six pairs of hex digits', () => {
    for (const mac of [
      '0g:11:22:33:44:55',
      '-1:11:22:33:44:55',
      '1:2:3:4:5:6',
    ]) {
      expect(eui64(mac)).toBeUndefined()
    }
  })
})

describe('transport', () => {
  it('halves on duplicate ACKs and restarts on a timeout', () => {
    const trace = renoTrace(
      12,
      8,
      new Map([
        [7, 'duplicate ACKs'],
        [10, 'timeout'],
      ] as const),
    )
    expect(trace.map((p) => p.cwnd)).toEqual([
      1, 2, 4, 8, 9, 10, 11, 5, 6, 7, 1, 2,
    ])
    // A loss shows in the round after it.
    expect(trace.slice(9, 11).map((p) => p.ssthresh)).toEqual([5, 3])
  })
  it('acknowledges the next byte still missing', () => {
    expect(cumulativeAcks([1, 2, 4, 5, 3, 6])).toEqual([2, 3, 3, 3, 6, 7])
  })
})
