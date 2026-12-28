import {
  linkLoads,
  maxMinFair,
  minimumPlusEqual,
  proportionalToMinimum,
  ringFairness,
  ringPath,
} from '@/domain/fair.ts'
import type { FairRound, RingFlow } from '@/domain/fair.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list, tn, trim } from '@/lib/format.ts'
import { exact, number, until } from './types.ts'
import type { Drill, SolutionStep } from './types.ts'

const tex = String.raw
const NODES = ['A', 'B', 'C', 'D', 'E', 'F'] as const
const name = (i: number) => NODES[i] ?? ''
const spanName = (id: string) =>
  id
    .split('>')
    .map((n) => name(Number(n)))
    .join(' to ')

function roundSteps(
  rounds: ReadonlyArray<FairRound>,
  label: (link: string) => string,
  flow: (id: string) => string,
  weighted = false,
): Array<SolutionStep> {
  return rounds.map((r) => ({
    do: `${label(r.link)} is the tightest: ${trim(r.residual)} left offers ${trim(r.share)} per ${weighted ? 'unit of weight' : 'flow'}. That settles ${r.fixed.map((f) => `${flow(f.id)} at ${trim(f.rate)}`).join(', ')}.`,
  }))
}

function randomFlows(rng: Rng): Array<RingFlow> {
  return Array.from({ length: 4 }, (_, i) => {
    const from = int(rng, 0, 4)
    return {
      id: String(i + 1),
      from,
      to: (from + int(rng, 1, 4)) % 5,
      direction: rng() < 0.7 ? ('cw' as const) : ('ccw' as const),
    }
  })
}

export const ringDrills: ReadonlyArray<Drill> = [
  {
    id: 'two-links',
    unit: '/rings',
    title: 'Max-min shares over three links',
    asks: 'Equal shares first, then with a weight',
    minutes: 9,
    make: (rng) => {
      const p = until(
        () => ({
          caps: [int(rng, 2, 9), int(rng, 2, 9), int(rng, 6, 15)].map(
            (v) => v * 60,
          ),
          weight: pick(rng, [2, 3]),
        }),
        ({ caps }) => new Set(caps).size === 3,
      )
      const links = p.caps.map((capacity, i) => ({
        id: `L${String(i + 1)}`,
        capacity,
      }))
      const flows = [
        { id: 'f1', links: ['L1'] },
        { id: 'f2', links: ['L1', 'L2', 'L3'] },
        { id: 'f3', links: ['L2', 'L3'] },
        { id: 'f4', links: ['L3'] },
      ]
      const equal = maxMinFair(links, flows)
      const heavy = maxMinFair(
        links,
        flows.map((f) => (f.id === 'f2' ? { ...f, weight: p.weight } : f)),
      )
      const label = (id: string) => `Link ${id.slice(1)}`
      const flow = (id: string) => `flow ${id.slice(1)}`
      const rate = (id: string, from = equal) => from.rates.get(id) ?? 0
      return {
        statement: [
          `Three links in a row have ${list(p.caps)} Mbit/s. Flow 1 uses link 1. Flow 2 uses all three. Flow 3 uses links 2 and 3. Flow 4 uses link 3. Every flow always has data to send.`,
        ],
        parts: [
          ...flows.map((f) => ({
            ask: `Max-min fair rate of flow ${f.id.slice(1)}?`,
            check: number(rate(f.id), 'Mbit/s'),
            solution:
              f.id === 'f1'
                ? roundSteps(equal.rounds, label, flow)
                : [{ do: `From the same rounds, ${trim(rate(f.id))} Mbit/s.` }],
          })),
          {
            ask: `Flow 2 now has weight ${String(p.weight)} and the others weight 1. What does flow 2 get?`,
            check: number(rate('f2', heavy), 'Mbit/s'),
            solution: roundSteps(heavy.rounds, label, flow, true),
          },
        ],
      }
    },
  },
  {
    id: 'ring-cut',
    unit: '/rings',
    title: 'Dual ring before and after a cut',
    asks: 'Intact rates, loopback path, post-cut rates',
    minutes: 14,
    make: (rng) => {
      const capacity = pick(rng, [10, 12, 60, 100])
      const p = until(
        () => ({ flows: randomFlows(rng), cut: int(rng, 0, 4) }),
        ({ flows, cut }) => {
          const a = ringFairness(5, capacity, flows)
          const b = ringFairness(5, capacity, flows, cut)
          const wrapped = b.paths.filter(
            (path, i) => path.length > (a.paths[i]?.length ?? 0) + 1,
          )
          return (
            a.rounds.length > 1 &&
            wrapped.length >= 1 &&
            new Set(flows.map((f) => `${String(f.from)}${String(f.to)}`))
              .size === 4 &&
            b.rates.get('1') !== a.rates.get('1')
          )
        },
      )
      const before = ringFairness(5, capacity, p.flows)
      const after = ringFairness(5, capacity, p.flows, p.cut)
      const broken = p.flows.find(
        (f) => ringPath(f, 5, p.cut).join() !== ringPath(f, 5).join(),
      )
      const pathOf = (f: RingFlow, cut?: number) =>
        ringPath(f, 5, cut).map(name).join('-')
      const flow = (id: string) => `flow ${id}`
      const least = Math.min(...before.rates.values())
      const cutName = `${name(p.cut)}-${name((p.cut + 1) % 5)}`
      return {
        statement: [
          `Five nodes A, B, C, D and E form a double ring. One ring turns clockwise (A, B, C, D, E, A), the other the opposite way. Each carries ${String(capacity)} Gbit/s on every span, and capacity is shared max-min fairly.`,
          `When a span is cut, the two nodes beside it loop traffic back onto the other ring. A frame leaves the ring when it reaches its destination.`,
        ],
        table: {
          caption: 'Flows',
          head: ['Flow', 'From, to', 'Path'],
          rows: p.flows.map((f) => [
            f.id,
            `${name(f.from)}, ${name(f.to)}`,
            pathOf(f),
          ]),
        },
        parts: [
          {
            ask: 'With the ring intact, what does the slowest flow get?',
            check: number(least, 'Gbit/s'),
            solution: roundSteps(before.rounds, spanName, flow),
          },
          {
            ask: 'And flow 1?',
            check: number(before.rates.get('1') ?? 0, 'Gbit/s'),
            solution: [
              {
                do: `From the rounds above, ${trim(before.rates.get('1') ?? 0)} Gbit/s.`,
              },
            ],
          },
          {
            ask: `The span ${cutName} is cut. What path does flow ${broken?.id ?? '1'} follow now?`,
            check: {
              kind: 'text',
              answer: broken === undefined ? '' : pathOf(broken, p.cut),
              hint: 'like A-B-A-E',
            },
            solution: [
              {
                do: `It travels towards the cut, turns back at the node beside it and goes round the other ring: ${broken === undefined ? '' : pathOf(broken, p.cut)}.`,
              },
            ],
          },
          {
            ask: 'What does flow 1 get after the cut?',
            check: number(after.rates.get('1') ?? 0, 'Gbit/s'),
            solution: [
              {
                do: `The paths are now ${p.flows.map((f) => `${f.id}: ${pathOf(f, p.cut)}`).join('; ')}.`,
              },
              ...roundSteps(after.rounds, spanName, flow),
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ring-recover',
    unit: '/rings',
    title: 'Recovering flow rates from link loads',
    asks: 'Post-cut flow rates and pre-cut peak link load',
    minutes: 10,
    make: (rng) => {
      const nodes = 6
      const solve = (
        paths: ReadonlyArray<ReadonlyArray<number>>,
        rates: ReadonlyArray<number>,
      ) => {
        // Peel the links: one with a single unknown flow gives its rate.
        const loads = linkLoads(paths, rates)
        const known = new Map<number, number>()
        const steps: Array<SolutionStep> = []
        const crossing = [...loads].map(([id, load]) => ({
          id,
          load,
          flows: paths.flatMap((path, i) =>
            path.some(
              (node, k) =>
                k > 0 && `${String(path[k - 1])}>${String(node)}` === id,
            )
              ? [i]
              : [],
          ),
        }))
        for (;;) {
          const next = crossing.find(
            (l) => l.flows.filter((f) => !known.has(f)).length === 1,
          )
          const flow = next?.flows.find((f) => !known.has(f))
          if (next === undefined || flow === undefined) {
            break
          }
          const settled = next.flows.filter((f) => f !== flow)
          const rate =
            next.load - settled.reduce((s, f) => s + (known.get(f) ?? 0), 0)
          known.set(flow, rate)
          steps.push({
            do:
              settled.length === 0
                ? `Only flow ${String(flow + 1)} uses ${spanName(next.id)}, so it carries ${String(rate)} Gbit/s.`
                : `${spanName(next.id)} carries ${String(next.load)} Gbit/s. Subtracting ${settled.length === 1 ? 'flow' : 'flows'} ${list(settled.map((f) => f + 1))} leaves ${String(rate)} Gbit/s for flow ${String(flow + 1)}.`,
          })
        }
        return { loads, known, steps }
      }
      const p = until(
        () => {
          const cut = int(rng, 0, nodes - 1)
          const flows = Array.from({ length: 3 }, (_, i): RingFlow => {
            const from = int(rng, 0, nodes - 1)
            const direction = rng() < 0.6 ? 'cw' : 'ccw'
            const hops = int(rng, 1, 2) * (direction === 'cw' ? 1 : -1)
            return {
              id: String(i + 1),
              from,
              to: (from + hops + nodes) % nodes,
              direction,
            }
          })
          return { cut, flows, rates: flows.map(() => int(rng, 1, 9)) }
        },
        ({ cut, flows, rates }) => {
          const now = flows.map((f) => ringPath(f, nodes, cut))
          const was = flows.map((f) => ringPath(f, nodes))
          const changed = now.filter((x, i) => x.join() !== was[i]?.join())
          const { known, steps } = solve(now, rates)
          return (
            changed.length >= 1 &&
            changed.length < 3 &&
            known.size === 3 &&
            // At least one rate has to be found by subtraction.
            steps.some((s) => s.do.includes('Subtracting')) &&
            new Set(now.map((x) => x.join())).size === 3 &&
            Math.max(...linkLoads(was, rates).values()) > Math.max(...rates)
          )
        },
      )
      const now = p.flows.map((f) => ringPath(f, nodes, p.cut))
      const was = p.flows.map((f) => ringPath(f, nodes))
      const { loads, steps } = solve(now, p.rates)
      const before = linkLoads(was, p.rates)
      const peak = Math.max(...before.values())
      const text = (path: ReadonlyArray<number>) => path.map(name).join('-')
      return {
        statement: [
          `Six nodes form a double ring, in the order A, B, C, D, E, F and back to A. Every flow used to take the shortest way round. The span ${name(p.cut)}-${name((p.cut + 1) % nodes)} has just been cut in both directions, and the nodes beside it loop the traffic back. The table shows the paths the flows follow now.`,
          `These links carry traffic, in Gbit/s: ${[...loads].map(([id, load]) => `${spanName(id)} ${String(load)}`).join(', ')}.`,
        ],
        table: {
          caption: 'After the cut',
          head: ['Flow', 'Path'],
          rows: now.map((path, i) => [String(i + 1), text(path)]),
        },
        parts: [
          ...p.rates.map((rate, i) => ({
            ask: `What does flow ${String(i + 1)} send?`,
            check: exact(rate, 'Gbit/s'),
            solution:
              i === 0
                ? steps
                : [{ do: `From the same steps, ${String(rate)} Gbit/s.` }],
          })),
          {
            ask: 'Before the cut every flow took the shortest way round. How much did the busiest link carry then?',
            check: exact(peak, 'Gbit/s'),
            solution: [
              {
                do: `The shortest paths were ${was.map((path, i) => `${String(i + 1)}: ${text(path)}`).join('; ')}.`,
              },
              {
                do: `Add the flows on each link: ${[...before].map(([id, load]) => `${spanName(id)} ${String(load)}`).join(', ')}. The ring needed ${String(peak)} Gbit/s.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'timed-transfers',
    unit: '/rings',
    title: 'Timed transfers and weights',
    asks: 'Interval-by-interval fair rates, total volume, weighted share',
    minutes: 11,
    make: (rng) => {
      const label = (id: string) => `Link ${id.slice(1)}`
      const flow = (id: string) => `flow ${id}`
      const make = () => ({
        first: pick(rng, [60, 80, 120, 150, 180]),
        second: pick(rng, [200, 240, 270, 360]),
        times: [
          { start: 0, lasts: int(rng, 3, 5) },
          { start: int(rng, 1, 2), lasts: int(rng, 2, 3) },
          { start: int(rng, 2, 4), lasts: int(rng, 2, 4) },
        ],
        weight: pick(rng, [2, 3, 4]),
      })
      type Draw = ReturnType<typeof make>
      const ids = ['1', '2', '3']
      const active = (d: Draw, s: number) =>
        ids.filter((_, i) => {
          const t = d.times[i]
          return t !== undefined && s >= t.start && s < t.start + t.lasts
        })
      const at = (d: Draw, s: number, weight = 1) =>
        maxMinFair(
          [
            { id: 'L1', capacity: d.first },
            { id: 'L2', capacity: d.second },
          ],
          active(d, s).map((id) => ({
            id,
            links: id === '1' ? ['L1', 'L2'] : ['L2'],
            weight: id === '1' ? weight : 1,
          })),
        )
      const endOf = (d: Draw) =>
        Math.max(...d.times.map((t) => t.start + t.lasts))
      const seconds = (d: Draw) => Array.from({ length: endOf(d) }, (_, s) => s)
      const p = until(make, (d) => {
        const full = seconds(d).find((s) => active(d, s).length === 3)
        return (
          full !== undefined &&
          seconds(d).every((s) => active(d, s).length > 0) &&
          at(d, full).rates.get('1') !== at(d, full, d.weight).rates.get('1') &&
          new Set(seconds(d).map((s) => at(d, s).rates.get('2'))).size > 2
        )
      })
      const full = seconds(p).find((s) => active(p, s).length === 3) ?? 0
      const equal = at(p, full)
      const heavy = at(p, full, p.weight)
      const slices = seconds(p).filter((s) => active(p, s).includes('2'))
      const rates = slices.map((s) => at(p, s).rates.get('2') ?? 0)
      const volume = rates.reduce((a, b) => a + b, 0)
      const span = `${String(full)} to ${String(full + 1)}`
      return {
        statement: [
          `Link 1 has ${String(p.first)} Mbit/s and link 2, right after it, ${String(p.second)}. Flow 1 crosses both. Flows 2 and 3 use only link 2. Each sends as much as it is given for a limited time.`,
        ],
        table: {
          caption: 'When each flow is active',
          head: ['Flow', 'Starts at, s', 'Lasts, s'],
          rows: p.times.map((t, i) => [
            String(i + 1),
            String(t.start),
            String(t.lasts),
          ]),
        },
        parts: [
          {
            ask: `Max-min fair rate of flow 1 from second ${span}?`,
            check: number(equal.rates.get('1') ?? 0, 'Mbit/s'),
            solution: [
              { do: 'All three flows are active.' },
              ...roundSteps(equal.rounds, label, flow),
            ],
          },
          {
            ask: `How many megabits does flow 2 transfer in all?`,
            check: number(volume, 'Mbit'),
            solution: [
              ...slices.map((s, i) => ({
                do: `**${String(s)} to ${String(s + 1)} s**, with ${list(active(p, s).map(flow))} active: flow 2 gets ${trim(rates[i] ?? 0)} Mbit/s.`,
              })),
              {
                do: 'Each stretch lasts one second, so the rates add up directly.',
                eq: tex`${rates.map((x) => tn(x)).join(' + ')} = ${tn(volume)}\text{ Mbit}`,
              },
            ],
          },
          {
            ask: `Flow 1 now has weight ${String(p.weight)} and the others weight 1. What does it get from second ${span}?`,
            check: number(heavy.rates.get('1') ?? 0, 'Mbit/s'),
            solution: [
              ...roundSteps(heavy.rounds, label, flow, true),
              {
                do: 'A weight only helps on the shared link. It cannot lift a flow above its own bottleneck.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'minimum-rates',
    unit: '/rings',
    title: 'Minimum-rate sharing rules',
    asks: 'Equal surplus, proportional to minimum, constant-rate traffic',
    minutes: 8,
    make: (rng) => {
      const minima = [int(rng, 1, 3), int(rng, 4, 6), int(rng, 7, 9)].map(
        (m) => m * 10,
      )
      const sum = minima.reduce((a, b) => a + b, 0)
      const capacity = sum + int(rng, 2, 8) * 15
      const fixed = pick(rng, [15, 30])
      const equal = minimumPlusEqual(capacity, minima)
      const prop = proportionalToMinimum(capacity, minima)
      const after = minimumPlusEqual(capacity - fixed, minima)
      const [m1 = 0, m2 = 0, m3 = 0] = minima
      return {
        statement: [
          `Three connections share a ${String(capacity)} Mbit/s link. Their contracts guarantee ${list(minima)} Mbit/s and all three can use as much as they are given.`,
        ],
        parts: [
          {
            ask: 'Each gets its minimum plus an equal part of the rest. Rate of the first?',
            check: number(equal[0] ?? 0, 'Mbit/s'),
            solution: [
              {
                do: 'Grant the minima, then split what is left.',
                eq: tex`${String(m1)} + \frac{${String(capacity)} - ${String(sum)}}{3} = ${tn(equal[0] ?? 0)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'The link is shared in proportion to the minima instead. Rate of the third?',
            check: number(prop[2] ?? 0, 'Mbit/s'),
            solution: [
              {
                do: 'The minima act as weights on the whole link.',
                eq: tex`${String(capacity)}\cdot\frac{${String(m3)}}{${String(sum)}} = ${tn(prop[2] ?? 0)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: `A constant-rate circuit of ${String(fixed)} Mbit/s is added and the first rule applies again. Rate of the second?`,
            check: number(after[1] ?? 0, 'Mbit/s'),
            solution: [
              {
                do: 'Constant-rate traffic comes off the top.',
                eq: tex`${String(m2)} + \frac{(${String(capacity)} - ${String(fixed)}) - ${String(sum)}}{3} = ${tn(after[1] ?? 0)}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
]
