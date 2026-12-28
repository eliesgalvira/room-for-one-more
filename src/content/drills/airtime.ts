import { OutOfDraws, simulateDcf } from '@/domain/dcf.ts'
import { int, pick } from '@/domain/rng.ts'
import {
  ACK_BYTES,
  CTS_BYTES,
  RTS_BYTES,
  TIMING,
  amsduBytes,
  amsduCount,
  amsduExchange,
  bitsPerSymbol,
  dataBytes,
  exchange,
  frameUs,
  isOfdm,
  meanBackoffUs,
  preambleUs,
  symbols,
  throughput,
  totalUs,
  txopExchange,
  txopFrames,
} from '@/domain/wifi.ts'
import type { Exchange, Phy, Timing } from '@/domain/wifi.ts'
import { list, tn, trim } from '@/lib/format.ts'
import { exact, number, until } from './types.ts'
import type { Drill, SolutionStep } from './types.ts'

const tex = String.raw
const g = (mbps: number): Phy => ({ kind: 'ofdm-g', mbps })
const b = (mbps: number): Phy => ({ kind: 'dsss-short', mbps })

const COMMON =
  'MAC header and FCS take 28 bytes, LLC/SNAP 8, an ACK or CTS 14 and an RTS 20.'
const G_RULE =
  'An 802.11g frame lasts 26 µs plus 4 µs for each started group of $4R$ bits, counting 22 extra bits.'
const B_RULE =
  'An 802.11b frame has a short preamble of 96 µs and then its bits at the data rate.'

const pure = (payload: number, mbps: number, rts = false): Exchange => ({
  payload,
  data: g(mbps),
  ack: g(mbps),
  control: g(6),
  timing: TIMING['11g'],
  rts,
})

const mixed = (payload: number, phy: Phy, rts = false): Exchange => ({
  payload,
  data: phy,
  ack: phy,
  control: b(2),
  timing: TIMING['11b'],
  rts,
})

function frameEq(name: string, bytes: number, phy: Phy): string {
  const total = tn(frameUs(bytes, phy))
  return isOfdm(phy)
    ? tex`T_{\text{${name}}} = ${String(preambleUs(phy.kind))} + \left\lceil\tfrac{22 + 8\cdot ${String(bytes)}}{${String(bitsPerSymbol(phy.mbps))}}\right\rceil\cdot 4 = ${String(preambleUs(phy.kind))} + ${String(symbols(bytes, phy.mbps))}\cdot 4 = ${total}\ \mu\text{s}`
    : tex`T_{\text{${name}}} = ${String(preambleUs(phy.kind))} + \tfrac{8\cdot ${String(bytes)}}{${String(phy.mbps)}} = ${total}\ \mu\text{s}`
}

function waitEq(t: Timing): string {
  return tex`${String(t.difs)} + \tfrac{${String(t.cwMin)}}{2}\cdot ${String(t.slot)} = ${tn(t.difs + meanBackoffUs(t))}\ \mu\text{s}`
}

function exchangeSteps(x: Exchange): Array<SolutionStep> {
  const wait = x.timing.difs + meanBackoffUs(x.timing)
  const data = frameUs(dataBytes(x.payload), x.data)
  const ack = frameUs(ACK_BYTES, x.ack)
  const reserve =
    x.rts === true
      ? frameUs(RTS_BYTES, x.control) +
        frameUs(CTS_BYTES, x.control) +
        2 * x.timing.sifs
      : 0
  return [
    { do: 'DIFS plus mean backoff.', eq: waitEq(x.timing) },
    {
      do: `Data frame payload plus headers: ${String(x.payload)} + 28 + 8 bytes.`,
      eq: frameEq('data', dataBytes(x.payload), x.data),
    },
    { do: 'ACK duration (14 bytes).', eq: frameEq('ACK', ACK_BYTES, x.ack) },
    ...(x.rts === true
      ? [
          {
            do: 'RTS (20 B) and CTS (14 B) at the control rate, each followed by SIFS.',
            eq: tex`\begin{aligned} T_{\text{RTS}} &= ${tn(frameUs(RTS_BYTES, x.control))} \\ T_{\text{CTS}} &= ${tn(frameUs(CTS_BYTES, x.control))} \end{aligned}`,
          },
        ]
      : []),
    {
      do: 'Sum all components.',
      eq: tex`${tn(wait)} + ${reserve > 0 ? tex`${tn(reserve)} + ` : ''}${tn(data)} + ${String(x.timing.sifs)} + ${tn(ack)} = ${tn(totalUs(exchange(x)))}\ \mu\text{s}`,
    },
  ]
}

const timing11g = 'DIFS is 28 µs, SIFS 10 µs, the slot 9 µs and CWmin 15.'
const timing11b = 'DIFS is 50 µs, SIFS 10 µs, the slot 20 µs and CWmin 31.'

export const airtimeDrills: ReadonlyArray<Drill> = [
  {
    id: 'one-exchange',
    unit: '/airtime',
    title: 'Single 802.11g exchange',
    asks: 'Data frame duration, exchange time, throughput, occupancy',
    minutes: 9,
    make: (rng) => {
      const payload = pick(rng, [400, 600, 700, 1100, 1200, 1300, 1400])
      const mbps = pick(rng, [12, 18, 24, 36, 48, 54])
      const rate = pick(rng, [40, 50, 100, 200])
      const x = pure(payload, mbps)
      const total = totalUs(exchange(x))
      const data = frameUs(dataBytes(payload), x.data)
      return {
        statement: [
          `A cell has only 802.11g stations. One of them sends IP packets of ${String(payload)} bytes at ${String(mbps)} Mbit/s and gets ACKs at the same rate. ${timing11g}`,
          `${COMMON} ${G_RULE}`,
        ],
        parts: [
          {
            ask: 'How long does the data frame last?',
            check: number(data, 'µs'),
            solution: [
              {
                do: 'Add the headers, then round up to whole symbols.',
                eq: frameEq('data', dataBytes(payload), x.data),
              },
            ],
          },
          {
            ask: 'How long does the whole exchange last on average?',
            check: number(total, 'µs'),
            solution: exchangeSteps(x),
          },
          {
            ask: 'What is the highest throughput above LLC?',
            check: number(throughput(payload, total), 'Mbit/s'),
            solution: [
              {
                do: 'Only the IP packet counts as useful.',
                eq: tex`\frac{8\cdot ${String(payload)}}{${tn(total)}} = ${tn(throughput(payload, total))}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: `The station only needs ${String(rate)} packets per second. What share of the time does it occupy the channel?`,
            check: number((rate * total) / 1e4, '%'),
            solution: [
              {
                do: 'Packets per second times the time of each.',
                eq: tex`${String(rate)}\cdot ${tn(total)}\ \mu\text{s} = ${tn((rate * total) / 1e4)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'mixed-cell',
    unit: '/airtime',
    title: 'Mixed 802.11b/g cell',
    asks: 'Exchange times, equal throughput, channel time share',
    minutes: 12,
    make: (rng) => {
      const payload = pick(rng, [600, 700, 1100, 1200, 1300, 1400])
      const fast = pick(rng, [12, 18, 24, 36, 54])
      const slow = pick(rng, [2, 5.5, 11])
      const xf = mixed(payload, g(fast))
      const xs = mixed(payload, b(slow))
      const tf = totalUs(exchange(xf))
      const ts = totalUs(exchange(xs))
      const each = throughput(payload, tf + ts)
      return {
        statement: [
          `Station G uses 802.11g at ${String(fast)} Mbit/s and station B uses 802.11b at ${String(slow)} Mbit/s. Both always have IP packets of ${String(payload)} bytes to send and win the channel equally often. Ignore collisions.`,
          `With an 802.11b station present, everyone uses its timing. ${timing11b} ACKs go at the rate of the data. ${COMMON} ${G_RULE} ${B_RULE}`,
        ],
        parts: [
          {
            ask: 'How long is one exchange of station G?',
            check: number(tf, 'µs'),
            solution: exchangeSteps(xf),
          },
          {
            ask: 'And one of station B?',
            check: number(ts, 'µs'),
            solution: exchangeSteps(xs),
          },
          {
            ask: 'What throughput does each station get?',
            check: number(each, 'Mbit/s'),
            solution: [
              {
                do: 'In one cycle each sends one packet, so both get the same.',
                eq: tex`\frac{8\cdot ${String(payload)}}{${tn(tf)} + ${tn(ts)}} = ${tn(each)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'What share of the time does station B hold the channel?',
            check: number((100 * ts) / (tf + ts), '%'),
            solution: [
              {
                do: 'Its exchange over the cycle.',
                eq: tex`\frac{${tn(ts)}}{${tn(tf + ts)}} = ${tn((100 * ts) / (tf + ts))}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'reservation',
    unit: '/airtime',
    title: 'RTS/CTS overhead',
    asks: 'RTS duration, full exchange time, throughput cost',
    minutes: 9,
    make: (rng) => {
      const payload = pick(rng, [300, 600, 700, 1100, 1400])
      const mbps = pick(rng, [18, 24, 48, 54])
      const plain = pure(payload, mbps)
      const safe = pure(payload, mbps, true)
      const tp = totalUs(exchange(plain))
      const ts = totalUs(exchange(safe))
      const rts = frameUs(RTS_BYTES, g(6))
      return {
        statement: [
          `An 802.11g station sends IP packets of ${String(payload)} bytes at ${String(mbps)} Mbit/s, with ACKs at that rate. RTS and CTS go at 6 Mbit/s so that everybody can read them. ${timing11g}`,
          `${COMMON} ${G_RULE}`,
        ],
        parts: [
          {
            ask: 'How long does the RTS last?',
            check: number(rts, 'µs'),
            solution: [
              {
                do: '20 bytes at 6 Mbit/s.',
                eq: frameEq('RTS', RTS_BYTES, g(6)),
              },
            ],
          },
          {
            ask: 'How long is the exchange with RTS/CTS?',
            check: number(ts, 'µs'),
            solution: exchangeSteps(safe),
          },
          {
            ask: 'How much throughput does the reservation cost when nobody collides?',
            check: number(
              throughput(payload, tp) - throughput(payload, ts),
              'Mbit/s',
              0.02,
            ),
            solution: [
              {
                do: `Without it the exchange lasts ${trim(tp)} µs.`,
                eq: tex`\frac{${String(payload * 8)}}{${tn(tp)}} - \frac{${String(payload * 8)}}{${tn(ts)}} = ${tn(throughput(payload, tp) - throughput(payload, ts))}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'txop',
    unit: '/airtime',
    title: 'TXOP air-time sharing',
    asks: 'Frames per TXOP and station throughput',
    minutes: 12,
    make: (rng) => {
      const limit = pick(rng, [3000, 5000, 6000])
      const payload = pick(rng, [600, 700, 1100])
      const fast = pick(rng, [24, 36, 54])
      const slow = pick(rng, [5.5, 11])
      const xf = mixed(payload, g(fast))
      const xs = mixed(payload, b(slow))
      const nf = txopFrames(xf, limit)
      const ns = txopFrames(xs, limit)
      const tf = totalUs(txopExchange(xf, nf))
      const ts = totalUs(txopExchange(xs, ns))
      const one = (x: Exchange) =>
        frameUs(dataBytes(payload), x.data) + 10 + frameUs(ACK_BYTES, x.ack)
      const fit = (x: Exchange, n: number): SolutionStep => ({
        do: `One data frame, SIFS and ACK take ${trim(one(x))} µs, and a SIFS separates each pair from the next.`,
        eq: tex`n = \left\lfloor\frac{${String(limit)} + 10}{${tn(one(x))} + 10}\right\rfloor = ${String(n)}`,
      })
      return {
        statement: [
          `Every station may keep the channel for up to ${String(limit)} µs each time it wins it. The limit runs from the first data frame to the last ACK and only whole exchanges are allowed.`,
          `Station G sends 802.11g at ${String(fast)} Mbit/s and station B 802.11b at ${String(slow)} Mbit/s. Both have endless IP packets of ${String(payload)} bytes and win equally often. ACKs go at the rate of the data. ${timing11b} ${COMMON} ${G_RULE} ${B_RULE}`,
        ],
        parts: [
          {
            ask: 'How many frames does station G send per turn?',
            check: number(nf, 'frames', 0),
            solution: [fit(xf, nf)],
          },
          {
            ask: 'And station B?',
            check: number(ns, 'frames', 0),
            solution: [fit(xs, ns)],
          },
          {
            ask: 'What throughput does station G get?',
            check: number(throughput(payload * nf, tf + ts), 'Mbit/s'),
            solution: [
              {
                do: 'Each turn also pays DIFS and backoff once.',
                eq: tex`T_G = 360 + ${String(nf)}\cdot ${tn(one(xf))} + ${String(nf - 1)}\cdot 10 = ${tn(tf)} \qquad T_B = 360 + ${String(ns)}\cdot ${tn(one(xs))} + ${String(ns - 1)}\cdot 10 = ${tn(ts)}`,
              },
              {
                do: 'Its bits per cycle over the cycle.',
                eq: tex`\frac{${String(nf)}\cdot ${String(payload * 8)}}{${tn(tf + ts)}} = ${tn(throughput(payload * nf, tf + ts))}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'aggregation',
    unit: '/airtime',
    title: 'A-MSDU aggregation',
    asks: 'Subframes per batch, frame duration, throughput',
    minutes: 10,
    make: (rng) => {
      const payload = pick(rng, [300, 600, 700, 1100, 1300])
      const mbps = pick(rng, [24, 48, 54])
      const x = pure(payload, mbps)
      const n = amsduCount(payload)
      const body = amsduBytes(payload, n)
      const total = totalUs(amsduExchange(x, n))
      const single = totalUs(exchange(x))
      const sub = 14 + payload
      const padded = Math.ceil(sub / 4) * 4
      return {
        statement: [
          `An 802.11 station at ${String(mbps)} Mbit/s has a queue of IP packets of ${String(payload)} bytes. It packs as many as it can into an A-MSDU of at most 7935 bytes. Each one gets a 14-byte subheader, and all but the last are padded to a multiple of 4 bytes.`,
          `The MAC header and FCS take 28 bytes and LLC/SNAP 8, counted once for the whole frame. ACKs have 14 bytes and go at the data rate. ${timing11g} ${G_RULE}`,
        ],
        parts: [
          {
            ask: 'How many packets fit?',
            check: number(n, 'packets', 0),
            solution: [
              {
                do: `Each needs 14 + ${String(payload)} = ${String(sub)} bytes, ${String(padded)} with padding.`,
                eq: tex`${String(n - 1)}\cdot ${String(padded)} + ${String(sub)} = ${String(body)} \le 7935`,
              },
            ],
          },
          {
            ask: 'How long does the aggregated data frame last?',
            check: number(frameUs(dataBytes(body), g(mbps)), 'µs'),
            solution: [
              {
                do: `One MAC and one LLC header for the whole batch: ${String(body)} + 28 + 8 bytes.`,
                eq: frameEq('data', dataBytes(body), g(mbps)),
              },
            ],
          },
          {
            ask: 'What throughput does that give?',
            check: number(throughput(payload * n, total), 'Mbit/s'),
            solution: [
              {
                do: 'One DIFS, one mean backoff, one ACK.',
                eq: tex`\frac{${String(n)}\cdot ${String(payload * 8)}}{${tn(total)}} = ${tn(throughput(payload * n, total))}\text{ Mbit/s}`,
              },
              {
                do: `Sent one by one, the same packets reach ${trim(throughput(payload, single))} Mbit/s.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'through-the-ap',
    unit: '/airtime',
    title: 'Two-hop flow through the AP',
    asks: 'Packet rate, two-hop air time, channel occupancy',
    minutes: 10,
    make: (rng) => {
      const payload = pick(rng, [600, 700, 1200, 1400])
      const up = pick(rng, [24, 36, 54])
      const down = pick(rng, [12, 18, 24])
      const video = pick(rng, [1, 2, 3])
      const a = totalUs(exchange(pure(payload, up)))
      const c = totalUs(exchange(pure(payload, down)))
      const pps = (video * 1e6) / (payload * 8)
      const share = (pps * (a + c)) / 1e6
      return {
        statement: [
          `Station 1 streams a ${String(video)} Mbit/s video to station 2. Both belong to the same access point, in a cell with only 802.11g. Station 1 transmits at ${String(up)} Mbit/s. The access point reaches station 2 at ${String(down)} Mbit/s. IP packets have ${String(payload)} bytes.`,
          `${timing11g} ACKs go at the data rate. ${COMMON} ${G_RULE}`,
        ],
        parts: [
          {
            ask: 'How many packets per second does the video produce?',
            check: number(pps, 'packets/s'),
            solution: [
              {
                do: 'Rate over packet size.',
                eq: tex`\frac{${String(video)}\cdot 10^6}{8\cdot ${String(payload)}} = ${tn(pps)}`,
              },
            ],
          },
          {
            ask: 'How much air time does each packet use in all?',
            check: number(a + c, 'µs'),
            solution: [
              {
                do: `It crosses the air twice. Station 1 to the access point at ${String(up)} Mbit/s takes ${trim(a)} µs and the second hop at ${String(down)} Mbit/s takes ${trim(c)} µs.`,
                eq: tex`${tn(a)} + ${tn(c)} = ${tn(a + c)}\ \mu\text{s}`,
              },
            ],
          },
          {
            ask: 'What share of the channel does the video use?',
            check: number(share * 100, '%'),
            solution: [
              {
                do: 'Packets per second times time per packet.',
                eq: tex`${tn(pps)}\cdot ${tn(a + c)}\ \mu\text{s} = ${tn(share * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'dcf-sequence',
    unit: '/airtime',
    title: 'DCF backoff and collision trace',
    asks: 'Collision time, transmission order, finishing time',
    minutes: 12,
    make: (rng) => {
      const timing = {
        difs: pick(rng, [40, 50]),
        sifs: 10,
        data: pick(rng, [150, 200, 300]),
        ack: pick(rng, [30, 40, 50]),
      }
      const names = ['Station 1', 'Station 2', 'Station 3']
      const make = () => {
        const stations = names.map((id, i) => ({
          id,
          arrivals: [i === 0 ? 0 : int(rng, 6, 30) * 10],
          backoffs: Array.from({ length: 5 }, () => int(rng, 1, 8) * 20),
        }))
        return stations
      }
      const simulate = (stations: ReturnType<typeof make>) => {
        try {
          return simulateDcf(stations, timing)
        } catch (error) {
          if (error instanceof OutOfDraws) {
            return undefined
          }
          throw error
        }
      }
      const stations = until(make, (s) => {
        const r = simulate(s)
        return (
          r !== undefined &&
          r.busy.filter((x) => x.kind === 'collision').length === 1 &&
          r.draws.length >= 4
        )
      })
      const run = simulateDcf(stations, timing)
      const crash = run.busy.find((x) => x.kind === 'collision')
      const order = run.busy
        .filter((x) => x.kind === 'success')
        .map((x) => x.stations[0] ?? '')
      const used = (id: string) => run.draws.filter((d) => d.id === id)
      return {
        statement: [
          `Three stations share a channel with basic access. DIFS is ${String(timing.difs)} µs, SIFS ${String(timing.sifs)}, every data frame ${String(timing.data)} and every ACK ${String(timing.ack)} µs. Propagation is instantaneous.`,
          'A frame that finds the channel idle for a DIFS goes straight out. Any other frame draws a backoff. After a collision there is no ACK, and the stations involved wait DIFS and a new backoff.',
        ],
        table: {
          caption: 'Each station has one frame',
          head: ['Station', 'Frame arrives, µs', 'Backoffs drawn, µs'],
          rows: stations.map((s) => [
            s.id,
            String(s.arrivals[0] ?? 0),
            used(s.id).length === 0
              ? 'none needed'
              : used(s.id)
                  .map((d) => String(d.value))
                  .join(', then '),
          ]),
        },
        parts: [
          {
            ask: 'When does the collision start?',
            check: exact(crash?.from ?? 0, 'µs'),
            solution: run.busy
              .slice(0, crash === undefined ? 0 : run.busy.indexOf(crash) + 1)
              .map((x) => ({
                do:
                  x.kind === 'collision'
                    ? `**${trim(x.from)} µs.** ${list(x.stations)} reach zero together and collide until ${trim(x.to)} µs.`
                    : `**${trim(x.from)} to ${trim(x.to)} µs.** ${x.stations[0] ?? ''} sends and gets its ACK.${x.frozen.length === 0 ? '' : ` Waiting: ${x.frozen.map((f) => `${f.id} with ${trim(f.left)} µs left`).join(', ')}.`}`,
              })),
          },
          {
            ask: 'Which station is the last to succeed?',
            check: {
              kind: 'choice',
              options: names,
              correct: names.indexOf(order.at(-1) ?? ''),
            },
            solution: [{ do: `Successes come in this order: ${list(order)}.` }],
          },
          {
            ask: 'When does the last ACK end?',
            check: exact(run.end, 'µs'),
            solution: run.busy
              .slice(crash === undefined ? 0 : run.busy.indexOf(crash) + 1)
              .map((x) => ({
                do: `**${trim(x.from)} to ${trim(x.to)} µs.** ${x.stations[0] ?? ''} sends and gets its ACK.`,
              })),
          },
        ],
      }
    },
  },
]
