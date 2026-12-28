import {
  allocate,
  compressV6,
  contains,
  describe,
  eui64,
  formatIp,
  formatPrefix,
  lookup,
  parsePrefix,
} from '@/domain/ip.ts'
import type { Prefix, Route } from '@/domain/ip.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { choose, number, open, sample } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw
const NONE: Prefix = { network: 0, length: 0 }
const prefix = (text: string) => parsePrefix(text) ?? NONE

const theory = (rng: Rng): Array<Part> => [
  choose(
    rng,
    'A PC behind a gateway without NAT reaches a server, but no answer comes back. What is missing?',
    [
      'A route on the server side towards the subnet of the PC',
      'A DNS record for the PC',
      'An ARP entry for the server on the PC',
      'A default route on the PC',
    ],
    'The request arrived, so the way out works. The server sends its answer to its own default gateway, which knows nothing of that subnet.',
  ),
  choose(
    rng,
    'A packet crosses three routers without NAT. Which addresses change on the way?',
    [
      'The MAC addresses, on every hop',
      'The IP addresses, on every hop',
      'Both, on every hop',
      'None',
    ],
    'IP addresses name the two ends. MAC addresses name the two ends of each link.',
  ),
  choose(
    rng,
    'Why is the DHCP Request a broadcast even though the host already knows the server?',
    [
      'The other servers that made an offer must learn it was not taken',
      'The host has forgotten the address of the server',
      'UDP does not allow anything else',
      'So the router can record the lease',
    ],
    'Several servers may have offered. The broadcast names the chosen one and frees the rest.',
  ),
  choose(
    rng,
    'What replaces ARP in IPv6?',
    [
      'Neighbour Discovery, with multicast ICMPv6',
      'DHCPv6',
      'Broadcast ARP with longer addresses',
      'Nothing: the MAC is always inside the address',
    ],
    'IPv6 has no broadcast. A Neighbour Solicitation goes to the solicited-node multicast group of the target.',
  ),
  choose(
    rng,
    'A resolver asks the root server and gets a list of .org servers. What kind of query was it?',
    ['Iterative', 'Recursive', 'Reverse', 'Authoritative'],
    'The server answered with a referral and did no further work. The host asked its resolver recursively and the resolver did the rounds.',
  ),
  open(
    'What does NAT change in a packet, and what does the gateway need to remember?',
    [
      'On the way out, the source address and usually the source port.',
      'It recalculates the affected checksums.',
      'A table: inside address and port, outside port, protocol, and remote end.',
      'The answer is matched against it and rewritten. Unsolicited packets from outside match nothing.',
    ],
  ),
]

export const ipDrills: ReadonlyArray<Drill> = [
  {
    id: 'subnet-facts',
    unit: '/ip',
    title: 'IPv4 subnet calculation',
    asks: 'Network address, broadcast address, usable hosts',
    minutes: 5,
    make: (rng) => {
      const length = int(rng, 20, 29)
      const somewhere =
        10 * 2 ** 24 + int(rng, 1, 250) * 65536 + int(rng, 0, 65535)
      const p = prefix(`${formatIp(somewhere)}/${String(length)}`)
      const info = describe(p)
      const ip = int(rng, info.first, info.last)
      return {
        statement: [
          `A host has the address **${formatIp(ip)}/${String(length)}**.`,
        ],
        parts: [
          {
            ask: 'What is its network address?',
            check: {
              kind: 'text',
              answer: formatIp(p.network),
              hint: 'like 10.0.0.0',
            },
            solution: [
              {
                do: `Blocks of a /${String(length)} have ${String(info.size)} addresses. The mask is ${info.mask}. Clear the ${String(32 - length)} host bits: ${formatIp(p.network)}.`,
              },
            ],
          },
          {
            ask: 'And its broadcast address?',
            check: {
              kind: 'text',
              answer: formatIp(info.broadcast),
              hint: 'like 10.0.0.255',
            },
            solution: [
              { do: `Set all the host bits: ${formatIp(info.broadcast)}.` },
            ],
          },
          {
            ask: 'How many hosts can the subnet hold?',
            check: number(info.hosts, 'hosts', 0),
            solution: [
              {
                do: 'All combinations but the network and the broadcast.',
                eq: tex`2^{${String(32 - length)}} - 2 = ${String(info.hosts)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'subnet-plan',
    unit: '/ip',
    title: 'VLSM subnet planning',
    asks: 'Allocating three subnets largest first',
    minutes: 7,
    make: (rng) => {
      const base = prefix(`192.168.${String(int(rng, 1, 250))}.0/24`)
      const requests = [
        { name: 'Classroom', hosts: int(rng, 65, 120) },
        {
          name: 'Office',
          hosts: pick(rng, [int(rng, 31, 60), int(rng, 15, 29)]),
        },
        { name: 'Router link', hosts: 2 },
      ]
      const plan = allocate(base, requests)
      return {
        statement: [
          `Split ${formatPrefix(base)} into subnets for a classroom of ${String(requests[0]?.hosts ?? 0)} hosts, an office of ${String(requests[1]?.hosts ?? 0)} and a link between two routers. Give each the smallest block that fits, starting from the lowest address with the largest subnet.`,
        ],
        parts: plan.map((r) => {
          const p = r.prefix ?? NONE
          return {
            ask: `Block for the ${r.name.toLowerCase()}?`,
            check: {
              kind: 'text' as const,
              answer: formatPrefix(p),
              hint: 'like 192.168.1.0/26',
            },
            solution: [
              {
                do: `${String(r.hosts)} hosts plus network and broadcast need ${String(r.hosts + 2)} addresses.`,
                eq: tex`2^{${String(32 - p.length)}} = ${String(2 ** (32 - p.length))} \ge ${String(r.hosts + 2)} \ \Rightarrow\ /${String(p.length)}`,
              },
              { do: `The next free aligned block is ${formatPrefix(p)}.` },
            ],
          }
        }),
      }
    },
  },
  {
    id: 'forwarding-table',
    unit: '/ip',
    title: 'Longest-prefix lookup',
    asks: 'Selecting the next hop for four destinations',
    minutes: 6,
    make: (rng) => {
      const n = int(rng, 16, 30)
      const third = int(rng, 1, 15) * 16
      const base = `172.${String(n)}`
      const routes: ReadonlyArray<Route> = [
        { prefix: prefix(`${base}.0.0/16`), via: '10.0.0.2', dev: 'eth0' },
        {
          prefix: prefix(`${base}.${String(third)}.0/20`),
          via: '10.0.0.3',
          dev: 'eth0',
        },
        {
          prefix: prefix(`${base}.${String(third + 2)}.0/24`),
          via: '10.0.0.4',
          dev: 'eth0',
        },
        { prefix: NONE, via: '10.0.0.1', dev: 'eth0' },
      ]
      const hosts = [
        `${base}.${String(third + 2)}.${String(int(rng, 1, 254))}`,
        `${base}.${String(third + int(rng, 3, 15))}.${String(int(rng, 1, 254))}`,
        `${base}.${String((third + 16 + int(rng, 0, 30)) % 256)}.${String(int(rng, 1, 254))}`,
        `172.${String(n + 1)}.${String(third)}.${String(int(rng, 1, 254))}`,
      ]
      const hops = ['10.0.0.1', '10.0.0.2', '10.0.0.3', '10.0.0.4']
      return {
        statement: ['A router has this forwarding table.'],
        table: {
          caption: 'Forwarding table',
          head: ['Destination', 'Next hop'],
          rows: routes.map((r) => [
            r.prefix.length === 0 ? 'default' : formatPrefix(r.prefix),
            r.via ?? '',
          ]),
        },
        parts: hosts.map((h) => {
          const ip = prefix(`${h}/32`).network
          const best = lookup(routes, ip)
          const matches = routes.filter((r) => contains(r.prefix, ip))
          return {
            ask: `Where does a packet for ${h} go?`,
            check: {
              kind: 'choice' as const,
              options: hops,
              correct: hops.indexOf(best?.via ?? ''),
            },
            solution: [
              {
                do: `It matches ${matches.map((r) => (r.prefix.length === 0 ? 'the default route' : formatPrefix(r.prefix))).join(', ')}. The longest prefix wins, so it goes to ${best?.via ?? ''}.`,
              },
            ],
          }
        }),
      }
    },
  },
  {
    id: 'ipv6-short',
    unit: '/ip',
    title: 'IPv6 compression and EUI-64',
    asks: 'Shortest valid form and link-local address from a MAC',
    minutes: 5,
    make: (rng) => {
      const g = () => int(rng, 1, 0xffff)
      const groups = pick(rng, [
        [0x2001, 0xdb8, 0, 0, g(), 0, 0, int(rng, 1, 255)],
        [0x2001, 0xdb8, int(rng, 1, 255), 0, 0, 0, 0, g()],
        [0x2001, 0xdb8, 0, int(rng, 1, 15), 0, 0, 0, int(rng, 1, 255)],
      ])
      const full = groups.map((x) => x.toString(16).padStart(4, '0')).join(':')
      const mac = [
        pick(rng, [0x00, 0x3c, 0x52, 0xa4]),
        ...Array.from({ length: 5 }, () => int(rng, 1, 255)),
      ]
        .map((x) => x.toString(16).padStart(2, '0'))
        .join(':')
      const id = eui64(mac) ?? []
      const local = compressV6([0xfe80, 0, 0, 0, ...id])
      const flipped = (Number.parseInt(mac.slice(0, 2), 16) ^ 2)
        .toString(16)
        .padStart(2, '0')
      return {
        statement: [
          'Work with lower-case letters and the shortest legal form.',
        ],
        parts: [
          {
            ask: `Shorten ${full}.`,
            check: {
              kind: 'text',
              answer: compressV6(groups),
              hint: 'like 2001:db8::1',
            },
            solution: [
              {
                do: `Drop leading zeros in each group and replace the longest run of zero groups with \`::\`, once. If two runs tie, shorten the first. Result: ${compressV6(groups)}.`,
              },
            ],
          },
          {
            ask: `Which link-local address does the MAC ${mac} give with EUI-64?`,
            check: { kind: 'text', answer: local, hint: 'like fe80::1' },
            solution: [
              {
                do: `Insert ff:fe in the middle and flip the second lowest bit of the first byte: ${mac.slice(0, 2)} becomes ${flipped}.`,
              },
              { do: `After the prefix fe80::/64 that gives ${local}.` },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'ip-theory',
    unit: '/ip',
    title: 'IP concepts',
    asks: 'Three short questions drawn from six',
    minutes: 5,
    make: (rng) => ({
      statement: [],
      parts: sample(rng, theory(rng), 3),
    }),
  },
]
