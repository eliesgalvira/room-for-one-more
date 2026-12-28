import {
  spanningTree,
  switchFrame,
  minimumFrameBits,
} from '@/domain/ethernet.ts'
import type { SwitchEntry, Trunk } from '@/domain/ethernet.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list, tn } from '@/lib/format.ts'
import { choose, exact, open, sample, until } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng): Array<Part> => [
  choose(
    rng,
    'The two bytes after the source address read 0x0800. What are they?',
    [
      'A type: the payload is IPv4',
      'A length: 2048 bytes',
      'A VLAN identifier',
      'The start of the checksum',
    ],
    'Values from 0x0600 up are a type. Smaller ones are an 802.3 length, and an LLC header follows.',
  ),
  choose(
    rng,
    'Two switches are joined by two 1 Gbit/s cables. What is the usable capacity with spanning tree alone?',
    ['1 Gbit/s', '2 Gbit/s', 'Zero, the ports shut down', '500 Mbit/s'],
    'The two cables form a loop, so one is blocked. Link aggregation (LACP) makes them a single logical link and both carry traffic.',
  ),
  choose(
    rng,
    'What does spanning tree not promise?',
    [
      'The shortest path between every pair of switches',
      'A network without loops',
      'Recovery when a link fails',
      'That every switch stays reachable',
    ],
    'It finds the best path to the root. Two leaves may be neighbours over a blocked link and still talk through the root.',
  ),
  choose(
    rng,
    'Hosts in VLAN 10 and VLAN 20 share a switch. How does a packet get from one to the other?',
    [
      'Through a router or a layer 3 switch',
      'The switch changes the tag',
      'Through a trunk port',
      'By broadcasting an ARP request',
    ],
    'Each VLAN is its own broadcast domain and IP subnet. Crossing between subnets takes routing.',
  ),
  choose(
    rng,
    'An access point draws 22 W. Which standard is the least that can feed it?',
    ['802.3at', '802.3af', '802.3bt', '802.1Q'],
    '802.3af delivers about 13 W at the device from 15.4 W at the switch. 802.3at delivers 25.5 W.',
  ),
  choose(
    rng,
    'What does a store-and-forward switch gain over a cut-through one?',
    [
      'It checks the FCS and never forwards a damaged frame',
      'Lower latency',
      'A larger address table',
      'Fewer collisions',
    ],
    'It waits for the whole frame, which costs one frame time of delay. Cut-through starts sending as soon as it has read the destination.',
  ),
  open(
    'What does a switch do from the moment a frame enters to the moment it leaves?',
    [
      'Stores the frame in the input buffer and checks its FCS.',
      'Learns: source address and input port go into the table, with an age.',
      'Looks up the destination: known goes to one port, unknown or broadcast to all the others.',
      'Queues it at the output port until the line is free.',
    ],
  ),
  open(
    'Why does Ethernet have a minimum frame of 64 bytes, and does a switched network need it?',
    [
      'With CSMA/CD the sender must still be transmitting when a collision returns from the far end.',
      'So the transmission time must exceed the round trip.',
      'Full-duplex switched links have no collisions, so nothing requires it there.',
      'It is kept for compatibility.',
    ],
  ),
  open('Draw the parts inside a switch and say what each one does.', [
    'A physical and MAC interface per port, which receives frames and checks them.',
    'Buffers at the input, the output or shared, where frames wait.',
    'A table of MAC addresses with port and age, and the logic that searches it.',
    'A switching fabric (bus, shared memory or crossbar) that joins any input to any output.',
  ]),
  open(
    'Three hosts send without pause to a fourth on the same switch, all at the same rate. What goes wrong and what can be done?',
    [
      'Three times more arrives for that output than it can send.',
      'Its queue grows until the buffer is full, and then frames are lost.',
      'Flow control: the switch sends PAUSE before that and the senders wait.',
      'Or a faster link or an aggregated one towards the busy host.',
    ],
  ),
  open('How do Ethernet switches slow down a sender when buffers fill?', [
    'PAUSE frames (802.3x) stop the neighbour for a given time.',
    'They halt all traffic on the link, including uncongested flows.',
    'Priority flow control (802.1Qbb) pauses one priority class at a time.',
    'In half duplex, a switch could force collisions instead.',
  ]),
]

const TRUNK_ENDS = [
  ['1-2', 1, 2],
  ['1-3', 1, 3],
  ['2-4', 2, 4],
  ['3-4', 3, 4],
  ['2-3', 2, 3],
] as const

export const ethernetDrills: ReadonlyArray<Drill> = [
  {
    id: 'address-table',
    unit: '/ethernet',
    title: 'Switch MAC learning',
    asks: 'Output ports for three consecutive frames',
    minutes: 5,
    make: (rng) => {
      const hosts = ['A', 'B', 'C', 'D'] as const
      const [a = 'A', b = 'B', c = 'C'] = sample(rng, hosts, 4)
      const frames = [
        { src: a, dst: b },
        { src: b, dst: a },
        pick(rng, [
          { src: c, dst: b },
          { src: c, dst: a },
          { src: b, dst: c },
        ]),
      ]
      const port = (h: string) => hosts.findIndex((x) => x === h) + 1
      let table: Array<SwitchEntry> = []
      const parts = frames.map((f): Part => {
        const known = table.some((e) => e.mac === f.dst)
        const r = switchFrame(table, 4, { ...f, port: port(f.src) })
        table = r.table
        const out =
          r.action.kind === 'flood'
            ? r.action.ports
            : r.action.kind === 'forward'
              ? [r.action.port]
              : []
        return {
          ask: `${f.src} sends a frame to ${f.dst}. Out of which ports does it go?`,
          check: {
            kind: 'multi',
            options: ['Port 1', 'Port 2', 'Port 3', 'Port 4'],
            correct: out.map((p) => p - 1),
          },
          solution: [
            {
              do: `${known ? `${f.dst} is in the table, on port ${String(port(f.dst))}, so the frame goes only there.` : `${f.dst} is not in the table, so the frame goes out of every port but the one it came from.`} The switch also records that ${f.src} is on port ${String(port(f.src))}.`,
            },
          ],
        }
      })
      return {
        statement: [
          'A switch has just been turned on. Hosts A, B, C and D are on ports 1, 2, 3 and 4. The frames below arrive one after another.',
        ],
        parts,
      }
    },
  },
  {
    id: 'spanning-tree',
    unit: '/ethernet',
    title: 'Spanning tree port selection',
    asks: 'Root bridge, blocked links, recalculation after a failure',
    minutes: 8,
    make: (rng) => {
      const bridges = [1, 2, 3, 4]
      const make = () => ({
        trunks: TRUNK_ENDS.map(
          ([id, x, y]): Trunk => ({
            id,
            ends: [x, y],
            cost: pick(rng, [4, 4, 19]),
          }),
        ),
        ids: sample(rng, [10, 20, 30, 40], 4),
      })
      const solve = (
        ids: ReadonlyArray<number>,
        trunks: ReadonlyArray<Trunk>,
      ) => {
        const id = (b: number) => ids[b - 1] ?? 0
        const tree = spanningTree(
          bridges.map(id),
          trunks.map((t) => ({ ...t, ends: [id(t.ends[0]), id(t.ends[1])] })),
        )
        const blocked = trunks
          .filter((t) =>
            [...(tree.roles.get(t.id)?.values() ?? [])].includes('blocked'),
          )
          .map((t) => t.id)
        return {
          root: bridges.find((b) => id(b) === tree.roots[0]) ?? 1,
          blocked,
        }
      }
      const p = until(make, ({ ids, trunks }) => {
        const s = solve(ids, trunks)
        return trunks.some(
          (t) =>
            !s.blocked.includes(t.id) &&
            solve(
              ids,
              trunks.filter((o) => o !== t),
            ).blocked.length === 1,
        )
      })
      const before = solve(p.ids, p.trunks)
      const broken = p.trunks.find((t) => !before.blocked.includes(t.id))
      const after = solve(
        p.ids,
        p.trunks.filter((t) => t !== broken),
      )
      const names = p.trunks.map((t) => t.id)
      return {
        statement: [
          `Four switches run spanning tree. Switch 1 has bridge ID ${String(p.ids[0] ?? 0)}, switch 2 has ${String(p.ids[1] ?? 0)}, switch 3 has ${String(p.ids[2] ?? 0)} and switch 4 has ${String(p.ids[3] ?? 0)}. Ties between equal paths go to the neighbour with the lower bridge ID.`,
        ],
        table: {
          caption: 'Links',
          head: ['Between', 'Cost'],
          rows: p.trunks.map((t) => [t.id, String(t.cost)]),
        },
        parts: [
          {
            ask: 'Which switch becomes the root?',
            check: {
              kind: 'choice',
              options: bridges.map((b) => `Switch ${String(b)}`),
              correct: before.root - 1,
            },
            solution: [{ do: 'The lowest bridge ID wins.' }],
          },
          {
            ask: 'Which links end up blocked?',
            check: {
              kind: 'multi',
              options: names,
              correct: before.blocked.map((b) => names.indexOf(b)),
            },
            solution: [
              {
                do: 'Each other switch keeps the port on its cheapest path to the root. Each link keeps the port of the end that is cheaper to the root. What is left is blocked.',
              },
              {
                do: `Four switches need three links, so two of the five are blocked: ${list(before.blocked)}.`,
              },
            ],
          },
          {
            ask: `The link ${broken?.id ?? ''} fails. Which links are blocked now?`,
            check: {
              kind: 'multi',
              options: names.filter((x) => x !== broken?.id),
              correct: after.blocked.map((b) =>
                names.filter((x) => x !== broken?.id).indexOf(b),
              ),
            },
            solution: [
              {
                do: `Run the same rules without that link. Four links remain, three are needed, and ${list(after.blocked)} is blocked.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'shortest-frame',
    unit: '/ethernet',
    title: 'CSMA/CD minimum frame size',
    asks: 'Collision detection over cable length and repeater delay',
    minutes: 5,
    make: (rng) => {
      const mbps = pick(rng, [10, 100])
      const metres = int(rng, 2, 20) * 100
      const trip = (2 * metres) / 200
      const delay = pick(rng, [1, 2, 3])
      const bits = minimumFrameBits(mbps, metres)
      const slower = bits + mbps * 2 * delay
      const enough = Math.ceil(slower / 8) <= 64
      const options = ['Yes', 'No']
      return {
        statement: [
          `A half-duplex CSMA/CD segment runs at ${String(mbps)} Mbit/s over ${String(metres)} m of cable. Signals travel at 200 000 km/s. Forget for a moment that the standard sets a minimum of its own.`,
        ],
        parts: [
          {
            ask: 'How many whole bytes must a frame have for its sender to notice any collision?',
            check: exact(Math.ceil(bits / 8), 'bytes'),
            solution: [
              {
                do: 'The sender must still be transmitting when the collision returns from the far end.',
                eq: tex`2\cdot\frac{${String(metres)}\text{ m}}{200\text{ m}/\mu\text{s}} = ${tn(trip)}\ \mu\text{s}`,
              },
              {
                do: 'Bits sent in that time, rounded up to whole bytes.',
                eq: tex`${String(mbps)}\cdot ${tn(trip)} = ${tn(bits)}\text{ bits} \qquad \left\lceil ${tn(bits)}/8 \right\rceil = ${String(Math.ceil(bits / 8))}\text{ bytes}`,
              },
            ],
          },
          {
            ask: `A repeater in the middle adds ${String(delay)} µs each way. And now?`,
            check: exact(Math.ceil(slower / 8), 'bytes'),
            solution: [
              {
                do: 'The delay counts twice as well.',
                eq: tex`\left\lceil\frac{${String(mbps)}\,(${tn(trip)} + 2\cdot ${String(delay)})}{8}\right\rceil = ${String(Math.ceil(slower / 8))}\text{ bytes}`,
              },
            ],
          },
          {
            ask: 'With the repeater, is the 64-byte minimum of Ethernet enough to detect every collision here?',
            check: { kind: 'choice', options, correct: enough ? 0 : 1 },
            solution: [
              {
                do: enough
                  ? `Yes. ${String(Math.ceil(slower / 8))} bytes would do, and no frame is shorter than 64.`
                  : `No. A frame of 64 bytes ends before the news comes back. The segment has to be shorter, or the frame at least ${String(Math.ceil(slower / 8))} bytes.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ethernet-theory',
    unit: '/ethernet',
    title: 'Ethernet concepts',
    asks: 'Four short questions drawn from eleven',
    minutes: 8,
    make: (rng) => ({
      statement: [],
      parts: sample(rng, theory(rng), 4),
    }),
  },
]
