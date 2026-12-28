export interface Unit {
  readonly n: number
  readonly path: string
  readonly short: string
  readonly title: string
  readonly question: string
  readonly topics: string
  /** Marks out of 100 collected by this topic in ten past papers. */
  readonly marks: number
}

/** Ordered by how much of the final each topic is worth. */
export const UNITS: ReadonlyArray<Unit> = [
  {
    n: 1,
    path: '/policing',
    short: 'Policing',
    title: 'Traffic contracts and policing',
    question: 'Did this packet arrive too early?',
    topics: 'Peak and mean rate, leaky bucket, jumping window, token bucket',
    marks: 22,
  },
  {
    n: 2,
    path: '/access',
    short: 'Access',
    title: 'Access networks',
    question: 'How many homes fit on one fibre?',
    topics: 'Copper, cable, optical budget, GEM slots, wholesale access',
    marks: 19,
  },
  {
    n: 3,
    path: '/airtime',
    short: 'Air time',
    title: 'Wi-Fi air time',
    question: 'Where does 54 Mbit/s go?',
    topics: 'Frame exchanges, mixed cells, RTS/CTS, TXOP, aggregation, DCF',
    marks: 18,
  },
  {
    n: 4,
    path: '/rings',
    short: 'Rings',
    title: 'Fair shares and rings',
    question: 'How do rates shift after a cut?',
    topics: 'Max-min fairness, weights, dual rings, loopback protection',
    marks: 14,
  },
  {
    n: 5,
    path: '/sdh',
    short: 'SDH',
    title: 'SDH dimensioning',
    question: 'How many circuits fit in one STM-1?',
    topics: 'Virtual containers, TUG-2, STM-N, utilisation',
    marks: 13,
  },
  {
    n: 6,
    path: '/contention',
    short: 'Contention',
    title: 'Contention and fairness in Wi-Fi',
    question: 'What happens when fifty stations contend?',
    topics: 'Saturation throughput, hidden stations, Jain index, addresses',
    marks: 8,
  },
  {
    n: 7,
    path: '/ethernet',
    short: 'Ethernet',
    title: 'Ethernet and switching',
    question: 'How do switches learn and prune loops?',
    topics: 'Address learning, ARP, spanning tree, VLAN, LACP, PoE',
    marks: 6,
  },
  {
    n: 8,
    path: '/ip',
    short: 'IP',
    title: 'IP addressing and routing',
    question: 'Which route entry matches?',
    topics: 'Subnets, forwarding, NAT, DHCP, DNS, IPv6',
    marks: 0,
  },
  {
    n: 9,
    path: '/transport',
    short: 'Transport',
    title: 'UDP and TCP',
    question: 'How much data can stay in flight?',
    topics: 'Sliding window, cumulative ACKs, flow and congestion control',
    marks: 0,
  },
]
