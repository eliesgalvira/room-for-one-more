import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import {
  cumulativeAcks,
  renoTrace,
  serialisationMs,
  windowToFill,
  windowUtilisation,
} from '@/domain/transport.ts'
import { tn, trim } from '@/lib/format.ts'
import { choose, number, open, sample } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng): Array<Part> => [
  choose(
    rng,
    'The receiver advertises a window of zero. What does the sender do?',
    [
      'Stops, and probes from time to time until the window opens',
      'Closes the connection',
      'Halves its congestion window',
      'Switches to UDP',
    ],
    'This is flow control: it protects the receiver. Probes are needed because the update that reopens the window could be lost.',
  ),
  choose(
    rng,
    'What limits how much a TCP sender may have in flight?',
    [
      'The smaller of the receiver window and the congestion window',
      'The larger of the two',
      'Only the receiver window',
      'The MSS',
    ],
    'One protects the receiver, the other the network. Both must be respected.',
  ),
  choose(
    rng,
    'A UDP stream and a TCP download meet at a full link. What happens?',
    [
      'TCP backs off and UDP keeps its rate',
      'They share equally',
      'UDP backs off first',
      'Both stop',
    ],
    'UDP has no congestion control of its own. TCP reads the losses as congestion and slows down.',
  ),
  choose(
    rng,
    'Why does a timeout cut the window to one segment while duplicate ACKs only halve it?',
    [
      'Duplicate ACKs prove that segments are still getting through',
      'Timeouts are caused by the receiver',
      'Duplicate ACKs only happen on Wi-Fi',
      'The timer is less precise',
    ],
    'Each duplicate ACK was triggered by a segment that arrived. Silence suggests that nothing is arriving.',
  ),
  open('Compare UDP and TCP.', [
    'TCP is connection oriented with a three-way handshake; UDP sends without asking.',
    'TCP numbers bytes, acknowledges and retransmits; UDP does not.',
    'TCP has flow and congestion control; UDP leaves that to the application.',
    'UDP keeps message boundaries and has an 8-byte header; TCP is a byte stream with 20 bytes or more.',
  ]),
]

export const transportDrills: ReadonlyArray<Drill> = [
  {
    id: 'fill-the-pipe',
    unit: '/transport',
    title: 'Sliding window utilisation',
    asks: 'Stop-and-wait throughput, windowed throughput, minimum full-utilisation window',
    minutes: 6,
    make: (rng) => {
      const mbps = pick(rng, [10, 20, 50, 100])
      const rtt = pick(rng, [10, 20, 40])
      const segment = pick(rng, [1000, 1250, 1500])
      const path = { mbps, rttMs: rtt, segmentBytes: segment }
      const one = serialisationMs(path)
      const w = int(rng, 4, 12)
      const need = windowToFill(path)
      const single = windowUtilisation(path, 1)
      return {
        statement: [
          `A sender uses segments of ${String(segment)} bytes on a ${String(mbps)} Mbit/s link. Propagation takes ${String(rtt)} ms there and back. ACKs are so short that their transmission time is negligible.`,
        ],
        parts: [
          {
            ask: 'What throughput does stop-and-wait reach?',
            check: number(single * mbps, 'Mbit/s'),
            solution: [
              {
                do: 'Time to put a segment on the link.',
                eq: tex`T = \frac{8\cdot ${String(segment)}}{${String(mbps)}\cdot 10^6} = ${tn(one, 3)}\text{ ms}`,
              },
              {
                do: 'One segment per cycle.',
                eq: tex`\frac{${tn(one, 3)}}{${tn(one, 3)} + ${String(rtt)}}\cdot ${String(mbps)} = ${tn(single * mbps, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: `And a window of ${String(w)} segments?`,
            check: number(windowUtilisation(path, w) * mbps, 'Mbit/s'),
            solution: [
              {
                do: `${String(w)} segments per cycle, never above the link rate.`,
                eq: tex`\min\!\left(${String(mbps)},\ ${String(w)}\cdot ${tn(single * mbps, 3)}\right) = ${tn(windowUtilisation(path, w) * mbps, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the smallest window that keeps the link busy all the time?',
            check: number(need, 'segments', 0),
            solution: [
              {
                do: 'Enough segments to cover the cycle.',
                eq: tex`\left\lceil\frac{${tn(one, 3)} + ${String(rtt)}}{${tn(one, 3)}}\right\rceil = ${String(need)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'reno',
    unit: '/transport',
    title: 'TCP Reno congestion window trace',
    asks: 'Window size, fast recovery drop, timeout threshold',
    minutes: 7,
    make: (rng) => {
      const threshold = pick(rng, [8, 16])
      const first = int(rng, 6, 8)
      const second = first + int(rng, 3, 5)
      const trace = renoTrace(
        second + 4,
        threshold,
        new Map([
          [first, 'duplicate ACKs'],
          [second, 'timeout'],
        ] as const),
      )
      const at = (r: number) => trace[r - 1]
      const row = trace.map(
        (p) => `round ${String(p.round)}: ${String(p.cwnd)}`,
      )
      return {
        statement: [
          `A TCP Reno sender starts with a window of 1 segment and a threshold of ${String(threshold)}. The window doubles every round trip until it reaches the threshold, then grows by one segment per round trip.`,
          `In round ${String(first)} it gets three duplicate ACKs. In round ${String(second)} the timer expires. Ignore the temporary growth of fast recovery.`,
        ],
        parts: [
          {
            ask: `How large is the window in round ${String(first)}?`,
            check: number(at(first)?.cwnd ?? 0, 'segments', 0),
            solution: [
              {
                do: `It doubles up to ${String(threshold)} and then adds one per round: ${row.slice(0, first).join(', ')}.`,
              },
            ],
          },
          {
            ask: `And in round ${String(first + 1)}?`,
            check: number(at(first + 1)?.cwnd ?? 0, 'segments', 0),
            solution: [
              {
                do: 'Duplicate ACKs halve the window, rounding down, and growth stays linear.',
                eq: tex`\left\lfloor ${String(at(first)?.cwnd ?? 0)}/2 \right\rfloor = ${String(at(first + 1)?.cwnd ?? 0)}`,
              },
            ],
          },
          {
            ask: `What is the threshold after the timeout in round ${String(second)}?`,
            check: number(at(second + 1)?.ssthresh ?? 0, 'segments', 0),
            solution: [
              {
                do: `Half of the window at that moment, which was ${String(at(second)?.cwnd ?? 0)}, and never below 2.`,
              },
            ],
          },
          {
            ask: `How large is the window in round ${String(second + 3)}?`,
            check: number(at(second + 3)?.cwnd ?? 0, 'segments', 0),
            solution: [
              {
                do: `After a timeout it starts again from 1: ${row.slice(second, second + 3).join(', ')}.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'cumulative-acks',
    unit: '/transport',
    title: 'Cumulative TCP ACKs',
    asks: 'Sequence and ACK byte numbers around a lost segment',
    minutes: 5,
    make: (rng) => {
      const size = pick(rng, [500, 1000, 1460])
      const base = pick(rng, [1, 1001, 5001])
      const lost = int(rng, 2, 3)
      const order = [1, 2, 3, 4, 5, 6].filter((s) => s !== lost)
      const acks = cumulativeAcks([...order, lost])
      const byte = (segment: number) => base + (segment - 1) * size
      return {
        statement: [
          `A TCP sender transmits six segments of ${String(size)} bytes. The first carries sequence number ${String(base)}. Segment ${String(lost)} is lost, the others arrive in order, and the receiver acknowledges each one.`,
        ],
        parts: [
          {
            ask: `What sequence number does segment ${String(lost)} carry?`,
            check: number(byte(lost), '', 0),
            solution: [
              {
                do: 'Sequence numbers count bytes.',
                eq: tex`${String(base)} + ${String(lost - 1)}\cdot ${String(size)} = ${String(byte(lost))}`,
              },
            ],
          },
          {
            ask: 'What ACK number answers segment 6?',
            check: number(byte(acks[4] ?? 1), '', 0),
            solution: [
              {
                do: `The ACK names the next byte missing. Until the hole is filled, that is ${String(byte(lost))}.`,
              },
            ],
          },
          {
            ask: `Segment ${String(lost)} arrives at last. What does the receiver acknowledge?`,
            check: number(byte(7), '', 0),
            solution: [
              {
                do: `Everything it was holding: ${trim(6 * size)} bytes from ${String(base)}.`,
                eq: tex`${String(base)} + 6\cdot ${String(size)} = ${String(byte(7))}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'transport-theory',
    unit: '/transport',
    title: 'Transport concepts',
    asks: 'Three short questions drawn from five',
    minutes: 5,
    make: (rng) => ({
      statement: [],
      parts: sample(rng, theory(rng), 3),
    }),
  },
]
