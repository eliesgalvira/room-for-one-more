import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import {
  CONTAINERS,
  STM1_MBPS,
  addLoads,
  bestLoad,
  carriedMbps,
  fits,
  pack,
  roomFor,
  utilisation,
} from '@/domain/sdh.ts'
import type { Load } from '@/domain/sdh.ts'
import { tn } from '@/lib/format.ts'
import { choose, exact, number, sample, until } from './types.ts'
import type { Drill, Part, SolutionStep } from './types.ts'

const tex = String.raw

const sum = (load: Load) =>
  CONTAINERS.filter((c) => load[c.id] > 0)
    .map((c) => tex`${String(load[c.id])}\cdot ${String(c.rate)}`)
    .join(' + ')

const theory = (rng: Rng): Array<Part> => [
  choose(
    rng,
    'Why is an STM-1 exactly 155.52 Mbit/s?',
    [
      '270 columns of 9 bytes, sent 8000 times a second',
      '63 circuits of 2.048 Mbit/s plus signalling',
      'Four E4 signals',
      '260 columns of 9 bytes, sent 8000 times a second',
    ],
    '$270\\cdot 9\\cdot 8$ bits every 125 µs. The 260 columns are the payload alone, 149.76 Mbit/s.',
  ),
  choose(
    rng,
    'What does the pointer in an STM-1 allow?',
    [
      'The virtual container can start anywhere and slip against the frame',
      'The receiver can correct bit errors',
      'The multiplexer can encrypt the payload',
      'Two rings can protect each other',
    ],
    'Clocks differ slightly between networks. The pointer says where the container begins, so it can drift without buffering whole frames.',
  ),
  choose(
    rng,
    'What could SDH do that PDH could not?',
    [
      'Extract one 2 Mbit/s circuit without taking the whole signal apart',
      'Carry digital signals over fibre',
      'Multiplex circuits in time',
      'Carry telephone calls',
    ],
    'In PDH each level adds its own stuffing bits, so reaching one tributary means demultiplexing every level. In SDH the pointers lead straight to it.',
  ),
  choose(
    rng,
    'Three VC-12 and one VC-11 need how many TUG-2?',
    ['Two', 'One', 'Four', 'Three'],
    'One TUG-2 holds three VC-12 or four VC-11, never a mixture.',
  ),
  choose(
    rng,
    'Which overhead does a regenerator read?',
    ['RSOH', 'MSOH', 'POH', 'None'],
    'The first three rows of the section overhead belong to the regenerator section. MSOH is read where STM signals are multiplexed, and POH where the container is assembled and taken apart.',
  ),
  choose(
    rng,
    'How long does one STM-16 frame last?',
    ['125 µs', '7.8 µs', '2 ms', '16 ms'],
    'Every STM-N repeats 8000 times a second. A higher N puts more bytes in the same 125 µs.',
  ),
]

export const sdhDrills: ReadonlyArray<Drill> = [
  {
    id: 'free-places',
    unit: '/sdh',
    title: 'Remaining capacity in an STM-1',
    asks: 'Used TUG-2 slots, free VC-12 capacity, utilisation',
    minutes: 7,
    make: (rng) => {
      const load = until(
        (): Load => ({
          'VC-11': int(rng, 0, 11),
          'VC-12': int(rng, 1, 14),
          'VC-2': int(rng, 1, 9),
          'VC-3': int(rng, 0, 1),
        }),
        (l) => fits(l, 1) && roomFor('VC-12', l, 1) > 3 && l['VC-12'] % 3 !== 0,
      )
      const packing = pack(load)
      const used = packing.tug2Total + 7 * load['VC-3']
      const free = 21 - used
      const partial = packing.tug2['VC-12'] * 3 - load['VC-12']
      const room = roomFor('VC-12', load, 1)
      const names = CONTAINERS.filter((c) => load[c.id] > 0).map(
        (c) => `${String(load[c.id])} ${c.id}`,
      )
      return {
        statement: [
          `An STM-1 carries ${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}. A TUG-2 holds four VC-11, three VC-12 or one VC-2, never mixed.`,
        ],
        table: {
          caption: 'Tributary rates',
          head: ['Container', 'Mbit/s'],
          rows: CONTAINERS.map((c) => [c.id, String(c.rate)]),
        },
        parts: [
          {
            ask: 'How many of the 21 TUG-2 are in use?',
            check: number(used, 'TUG-2', 0),
            solution: [
              {
                do: 'Round up inside each kind. A VC-3 takes seven.',
                eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} + 7\cdot ${String(load['VC-3'])} = ${String(used)}`,
              },
            ],
          },
          {
            ask: 'How many more VC-12 fit?',
            check: number(room, 'VC-12', 0),
            solution: [
              {
                do: `Three in each of the ${String(free)} free TUG-2, plus ${String(partial)} in the VC-12 group that is not full.`,
                eq: tex`3\cdot ${String(free)} + ${String(partial)} = ${String(room)}`,
              },
            ],
          },
          {
            ask: 'What is the current utilisation using the container rates in the table?',
            check: number(utilisation(load, 1) * 100, '%'),
            solution: [
              {
                do: 'Sum the container tributary rates.',
                eq: tex`${sum(load)} = ${tn(carriedMbps(load), 3)}\text{ Mbit/s}`,
              },
              {
                do: 'Divide by the STM-1 line rate.',
                eq: tex`\frac{${tn(carriedMbps(load), 3)}}{155.52} = ${tn(utilisation(load, 1) * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'dimension-link',
    unit: '/sdh',
    title: 'Dimensioning an SDH link',
    asks: 'Container mapping, STM-1 count, both utilisation readings',
    minutes: 10,
    make: (rng) => {
      const load = until(
        (): Load => ({
          'VC-11': int(rng, 3, 20),
          'VC-12': int(rng, 4, 25),
          'VC-2': int(rng, 2, 12),
          'VC-3': int(rng, 1, 5),
        }),
        (l) => pack(l).stm1 >= 2,
      )
      const p = pack(load)
      const vc3 = p.vc3Slots - load['VC-3']
      const user = {
        a: pick(rng, [1, 1.2, 1.5]),
        b: pick(rng, [1.8, 2]),
        c: pick(rng, [4, 5, 6]),
        d: pick(rng, [20, 25, 34]),
      }
      const asked =
        load['VC-11'] * user.a +
        load['VC-12'] * user.b +
        load['VC-2'] * user.c +
        load['VC-3'] * user.d
      return {
        statement: [
          'A link must carry the circuits below. Each one travels in the smallest virtual container that covers its rate. Count VC-3 at 34.368 Mbit/s.',
        ],
        table: {
          caption: 'Demand',
          head: ['Circuits', 'Rate, Mbit/s'],
          rows: [
            [String(load['VC-11']), String(user.a)],
            [String(load['VC-12']), String(user.b)],
            [String(load['VC-2']), String(user.c)],
            [String(load['VC-3']), String(user.d)],
          ],
        },
        parts: [
          choose(
            rng,
            `Which container carries a circuit of ${String(user.c)} Mbit/s?`,
            ['VC-2', 'VC-12', 'VC-11', 'VC-3'],
            'VC-12 stops at 2.048 Mbit/s. VC-2 covers up to 6.312.',
          ),
          {
            ask: 'How many TUG-2 do the three smaller kinds need?',
            check: number(p.tug2Total, 'TUG-2', 0),
            solution: [
              {
                do: 'Fill whole TUG-2 of one kind at a time.',
                eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} = ${String(p.tug2Total)}`,
              },
            ],
          },
          {
            ask: 'How many STM-1 does the link need?',
            check: number(p.stm1, 'STM-1', 0),
            solution: [
              {
                do: `Seven TUG-2 take the room of one VC-3, so the small circuits need ${String(vc3)}.`,
                eq: tex`\left\lceil\tfrac{${String(p.tug2Total)}}{7}\right\rceil + ${String(load['VC-3'])} = ${String(p.vc3Slots)}`,
              },
              {
                do: 'Three of those per STM-1.',
                eq: tex`\left\lceil\tfrac{${String(p.vc3Slots)}}{3}\right\rceil = ${String(p.stm1)}`,
              },
            ],
          },
          {
            ask: 'What is the utilisation of the link, counting the rate each container is made for?',
            check: number(utilisation(load, p.stm1) * 100, '%'),
            solution: [
              {
                do: 'Add up the tributary rates.',
                eq: tex`${sum(load)} = ${tn(carriedMbps(load), 3)}\text{ Mbit/s}`,
              },
              {
                do: 'Divide by the line rate.',
                eq: tex`\frac{${tn(carriedMbps(load), 3)}}{${tn(p.stm1 * STM1_MBPS)}} = ${tn(utilisation(load, p.stm1) * 100)}\%`,
              },
            ],
          },
          {
            ask: 'What is the utilisation using only the requested customer rates?',
            check: number((asked / (p.stm1 * STM1_MBPS)) * 100, '%'),
            solution: [
              {
                do: 'Use the requested circuit rates from the demand table.',
                eq: tex`${String(load['VC-11'])}\cdot ${String(user.a)} + ${String(load['VC-12'])}\cdot ${String(user.b)} + ${String(load['VC-2'])}\cdot ${String(user.c)} + ${String(load['VC-3'])}\cdot ${String(user.d)} = ${tn(asked)}\text{ Mbit/s}`,
              },
              {
                do: 'Divide by the line rate.',
                eq: tex`\frac{${tn(asked)}}{${tn(p.stm1 * STM1_MBPS)}} = ${tn((asked / (p.stm1 * STM1_MBPS)) * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'end-to-end',
    unit: '/sdh',
    title: 'End-to-end capacity across two links',
    asks: 'Free VC-12 on each link and end-to-end limit',
    minutes: 8,
    make: (rng) => {
      const p = until(
        () => ({
          ab: {
            'VC-11': int(rng, 1, 11),
            'VC-12': int(rng, 0, 9),
            'VC-2': int(rng, 4, 12),
            'VC-3': int(rng, 0, 1),
          } satisfies Load,
          bc: {
            'VC-11': int(rng, 0, 9),
            'VC-12': int(rng, 5, 20),
            'VC-2': int(rng, 0, 6),
            'VC-3': int(rng, 2, 4),
          } satisfies Load,
        }),
        ({ ab, bc }) => {
          if (!fits(ab, 1) || !fits(bc, 2)) {
            return false
          }
          const a = roomFor('VC-12', ab, 1)
          const b = roomFor('VC-12', bc, 2)
          return a > 2 && b > 2 && a !== b && a < 40 && b < 40
        },
      )
      const free = (load: Load, stm: number): Array<SolutionStep> => {
        const packing = pack(load)
        const used = packing.tug2Total + 7 * load['VC-3']
        const gaps = packing.tug2['VC-12'] * 3 - load['VC-12']
        return [
          {
            do: `TUG-2 in use, out of ${String(21 * stm)}.`,
            eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} + 7\cdot ${String(load['VC-3'])} = ${String(used)}`,
          },
          {
            do: `Three VC-12 in each free TUG-2, plus ${String(gaps)} in a group that is not full.`,
            eq: tex`3\cdot ${String(21 * stm - used)} + ${String(gaps)} = ${String(roomFor('VC-12', load, stm))}`,
          },
        ]
      }
      const a = roomFor('VC-12', p.ab, 1)
      const b = roomFor('VC-12', p.bc, 2)
      return {
        statement: [
          'Node B stands between A and C. The link from A to B is one STM-1 and the link from B to C two. The table shows what they carry already.',
        ],
        table: {
          caption: 'Containers in use',
          head: ['Container', 'A to B', 'B to C'],
          rows: CONTAINERS.map((c) => [
            c.id,
            String(p.ab[c.id]),
            String(p.bc[c.id]),
          ]),
        },
        parts: [
          {
            ask: 'How many more VC-12 fit from A to B?',
            check: exact(a, 'VC-12'),
            solution: free(p.ab, 1),
          },
          {
            ask: 'And from B to C?',
            check: exact(b, 'VC-12'),
            solution: free(p.bc, 2),
          },
          {
            ask: 'How many new VC-12 can go all the way from A to C?',
            check: exact(Math.min(a, b), 'VC-12'),
            solution: [
              {
                do: 'A circuit needs a place on every link it crosses, so the fuller link decides.',
                eq: tex`\min(${String(a)},\ ${String(b)}) = ${String(Math.min(a, b))}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'both-directions',
    unit: '/sdh',
    title: 'Directional and symmetric SDH demands',
    asks: 'STM-1 per fibre direction, then with mirrored demands',
    minutes: 11,
    make: (rng) => {
      const demand = (): Load => ({
        'VC-11': int(rng, 0, 14),
        'VC-12': int(rng, 1, 16),
        'VC-2': int(rng, 0, 7),
        'VC-3': int(rng, 0, 3),
      })
      const p = until(
        () => ({ ab: demand(), ac: demand(), ca: demand() }),
        ({ ab, ac, ca }) => {
          const one = pack(addLoads(ab, ac)).stm1
          const both = pack(addLoads(ab, ac, ca)).stm1
          return one >= 2 && both > one && both < 6
        },
      )
      const count = (loads: ReadonlyArray<Load>): Array<SolutionStep> => {
        const load = addLoads(...loads)
        const packing = pack(load)
        return [
          {
            do: `Together: ${CONTAINERS.filter((c) => load[c.id] > 0)
              .map((c) => `${String(load[c.id])} ${c.id}`)
              .join(', ')}.`,
            eq: tex`\left\lceil\tfrac{${String(load['VC-11'])}}{4}\right\rceil + \left\lceil\tfrac{${String(load['VC-12'])}}{3}\right\rceil + ${String(load['VC-2'])} = ${String(packing.tug2Total)}\text{ TUG-2}`,
          },
          {
            do: 'Groups of seven, plus the VC-3, three per STM-1.',
            eq: tex`\left\lceil\tfrac{${String(packing.tug2Total)}}{7}\right\rceil + ${String(load['VC-3'])} = ${String(packing.vc3Slots)} \qquad \left\lceil\tfrac{${String(packing.vc3Slots)}}{3}\right\rceil = ${String(packing.stm1)}`,
          },
        ]
      }
      const forth = addLoads(p.ab, p.ac)
      const all = addLoads(p.ab, p.ac, p.ca)
      const share = utilisation(forth, pack(forth).stm1)
      return {
        statement: [
          'Traffic from A to C passes through B, where circuits can be taken out and put in. Every link has a separate fibre for each direction. The demands below go one way only.',
        ],
        table: {
          caption: 'Demands, in containers',
          head: ['Container', 'A to B', 'A to C', 'C to A'],
          rows: CONTAINERS.map((c) => [
            `${c.id}, ${String(c.rate)} Mbit/s`,
            String(p.ab[c.id]),
            String(p.ac[c.id]),
            String(p.ca[c.id]),
          ]),
        },
        parts: [
          {
            ask: 'How many STM-1 does the fibre from A to B need?',
            check: exact(pack(forth).stm1, 'STM-1'),
            solution: [
              { do: 'It carries what goes to B and what goes on to C.' },
              ...count([p.ab, p.ac]),
            ],
          },
          {
            ask: 'What is its utilisation, by the rates in the table?',
            check: number(share * 100, '%'),
            solution: [
              {
                do: 'Add up the rates carried.',
                eq: tex`${sum(forth)} = ${tn(carriedMbps(forth), 3)}\text{ Mbit/s}`,
              },
              {
                do: 'Divide by the line rate.',
                eq: tex`\frac{${tn(carriedMbps(forth), 3)}}{${String(pack(forth).stm1)}\cdot 155.52} = ${tn(share * 100)}\%`,
              },
            ],
          },
          {
            ask: 'And the fibre from B to A?',
            check: exact(pack(p.ca).stm1, 'STM-1'),
            solution: [
              { do: 'Only the demand from C to A runs that way.' },
              ...count([p.ca]),
            ],
          },
          {
            ask: 'Now every demand is needed in both directions. How many STM-1 does the fibre from A to B need?',
            check: exact(pack(all).stm1, 'STM-1'),
            solution: [
              {
                do: 'Each demand gets a mirror image, so the fibre from A to B also carries that of C to A. Both directions end up equal.',
              },
              ...count([p.ab, p.ac, p.ca]),
            ],
          },
        ],
      }
    },
  },
  {
    id: 'best-mix',
    unit: '/sdh',
    title: 'Optimal circuit mix in one STM-1',
    asks: 'Selecting circuits to maximise carried rate',
    minutes: 11,
    make: (rng) => {
      const demand = until(
        (): Load => ({
          'VC-11': int(rng, 5, 30),
          'VC-12': int(rng, 5, 30),
          'VC-2': int(rng, 2, 10),
          'VC-3': int(rng, 1, 2),
        }),
        (d) => {
          const { load, unique } = bestLoad(d, 1)
          return (
            unique &&
            pack(d).stm1 === 2 &&
            load['VC-3'] < d['VC-3'] &&
            load['VC-11'] > 0 &&
            load['VC-12'] > 0 &&
            CONTAINERS.filter((c) => load[c.id] < d[c.id]).length > 1
          )
        },
      )
      const { load } = bestLoad(demand, 1)
      const packing = pack(load)
      const used = packing.tug2Total + 7 * load['VC-3']
      const kept: Array<Part> = CONTAINERS.map((c, i) => ({
        ask: `How many ${c.id} does the operator keep?`,
        check: exact(load[c.id], c.id),
        solution:
          i === 0
            ? [
                {
                  do: 'What one full TUG-2 place earns with each container, in Mbit/s.',
                  eq: tex`\begin{aligned} \text{VC-2} &: 6.312 \\ \text{VC-11} &: 4\cdot 1.544 = 6.176 \\ \text{VC-12} &: 3\cdot 2.048 = 6.144 \\ \text{VC-3} &: 34.368/7 = 4.91 \end{aligned}`,
                },
                {
                  do: 'So fill places with VC-2 first, then with full groups of VC-11 and VC-12. A group that is not full earns less, and a VC-3 is worth its seven places only if small circuits cannot fill them better.',
                },
                {
                  do: 'Try each number of VC-3, fill the other places that way and compare what is carried, in Mbit/s.',
                  eq: tex`\begin{aligned} ${Array.from({ length: demand['VC-3'] + 1 }, (_, v) => tex`${String(v)}\text{ VC-3} &: ${tn(carriedMbps(bestLoad(demand, 1, v).load), 3)}`).join(tex` \\ `)} \end{aligned}`,
                },
                {
                  do: `The best mix uses ${String(used)} of the 21 places.`,
                  eq: tex`${String(packing.tug2['VC-11'])} + ${String(packing.tug2['VC-12'])} + ${String(load['VC-2'])} + 7\cdot ${String(load['VC-3'])} = ${String(used)}`,
                },
              ]
            : [
                {
                  do: `From the same reasoning, ${String(load[c.id])} of ${String(demand[c.id])}.`,
                },
              ],
      }))
      return {
        statement: [
          'One STM-1 has to serve the demand below, and it does not all fit. Income grows with the rate carried, so the operator keeps whatever mix fills the frame best. Any circuit may be refused on its own.',
        ],
        table: {
          caption: 'Demand',
          head: ['Container', 'Mbit/s each', 'Circuits'],
          rows: CONTAINERS.map((c) => [
            c.id,
            String(c.rate),
            String(demand[c.id]),
          ]),
        },
        parts: [
          ...kept,
          {
            ask: 'What utilisation does that reach?',
            check: number(utilisation(load, 1) * 100, '%'),
            solution: [
              {
                do: 'Add up the rates carried.',
                eq: tex`${sum(load)} = ${tn(carriedMbps(load), 3)}\text{ Mbit/s}`,
              },
              {
                do: 'Divide by the line rate.',
                eq: tex`\frac{${tn(carriedMbps(load), 3)}}{155.52} = ${tn(utilisation(load, 1) * 100)}\%`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'sdh-theory',
    unit: '/sdh',
    title: 'SDH concepts',
    asks: 'Four short questions drawn from six',
    minutes: 5,
    make: (rng) => ({
      statement: [],
      parts: sample(rng, theory(rng), 4),
    }),
  },
]
