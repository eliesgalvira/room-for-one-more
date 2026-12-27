import { jain, slidingJain } from '@/domain/contention.ts'
import { int, pick } from '@/domain/rng.ts'
import { ACK_BYTES, TIMING, dataBytes, frameUs } from '@/domain/wifi.ts'
import type { Rng } from '@/domain/rng.ts'
import { tn, trim } from '@/lib/format.ts'
import { choose, exact, number, open, sample } from './types.ts'
import type { Drill, Part } from './types.ts'

const tex = String.raw

const theory = (rng: Rng): Array<Part> => [
  choose(
    rng,
    'With basic access and a minimum window of 32 slots, what happens to saturation throughput as more than a few stations join?',
    [
      'It falls, because more time is lost in collisions',
      'It rises, because there is less idle time',
      'It stays constant',
      'It falls to zero after ten stations',
    ],
    'More contenders means a higher collision probability, and each collision wastes a whole data frame. With a window of 1024 slots it would rise first, because idle slots are the larger waste there.',
  ),
  choose(
    rng,
    'Why does RTS/CTS keep throughput nearly flat as stations join?',
    [
      'A collision wastes one short RTS, not a whole data frame',
      'It removes collisions altogether',
      'It makes the contention window larger',
      'Data frames travel at a higher rate',
    ],
    'Collisions still happen, on the RTS. They are cheap, so having more of them hardly matters.',
  ),
  choose(
    rng,
    'When is RTS/CTS a bad deal?',
    [
      'Short frames and few stations',
      'Long frames and many stations',
      'Hidden stations',
      'Low data rates',
    ],
    'The reservation is paid on every frame. With short frames it costs more than the collisions it avoids.',
  ),
  choose(
    rng,
    'A very large minimum window with only three stations gives low throughput. Why?',
    [
      'The channel sits idle while everyone counts down',
      'Collisions multiply',
      'ACKs are lost',
      'The access point runs out of memory',
    ],
    'There is a best window for each number of stations. Below it collisions dominate, above it idle slots do.',
  ),
  choose(
    rng,
    'Why does binary exponential backoff hurt short-term fairness?',
    [
      'The station that just collided waits longer, so the one that just won tends to win again',
      'It favours stations with short frames',
      'It gives the access point priority',
      'It uses the same random number in all stations',
    ],
    'A success resets the window to its minimum and a collision doubles it. Over long periods everybody evens out, over short ones they do not.',
  ),
  choose(
    rng,
    'In a frame from a station to its access point, what is address 1?',
    [
      'The BSSID',
      'The final destination',
      'The station itself',
      'The default gateway',
    ],
    'Address 1 is always the receiver on this hop. Going up to the access point that is the BSSID, and address 3 carries the final destination.',
  ),
  choose(
    rng,
    'Which three 2.4 GHz channels can coexist without overlap?',
    ['1, 6 and 11', '1, 4 and 7', '1, 2 and 3', '3, 6 and 9'],
    'Channels are 22 MHz wide and their centres only 5 MHz apart, so at least five numbers must separate them.',
  ),
  choose(
    rng,
    'Which wait lets an ACK beat every data frame to the channel?',
    ['SIFS', 'DIFS', 'PIFS', 'EIFS'],
    'SIFS is the shortest. No other station can count a DIFS before the ACK has started.',
  ),
  open('Explain the hidden station problem and how RTS/CTS helps.', [
    'Two stations reach the access point but do not hear each other.',
    'Each senses the channel idle while the other is sending, and they collide at the access point.',
    'The access point answers an RTS with a CTS that both can hear.',
    'The CTS carries a duration. Other stations set their NAV and stay quiet that long.',
  ]),
  open(
    'What does the Jain index measure and how do you read its curve against window size?',
    [
      'It compares the shares each host gets: 1 when equal, $1/N$ when one host takes everything.',
      'A window of $k$ packets slides over the sequence and the index is averaged.',
      'Long windows tend to 1, since access is fair in the long run.',
      'The shorter the window that reaches a target such as 0.95, the better the short-term fairness.',
    ],
  ),
  open('How does EDCA give voice priority over background traffic?', [
    'Four access categories, each with its own queue and backoff.',
    'Voice waits a shorter AIFS than background.',
    'Voice uses smaller CWmin and CWmax.',
    'A TXOP limit controls how long each category may hold the channel.',
  ]),
]

export const contentionDrills: ReadonlyArray<Drill> = [
  {
    id: 'slot-by-slot',
    unit: '/contention',
    title: 'Throughput from slot probabilities',
    asks: 'Busy, successful, the throughput, and what noise takes away',
    minutes: 13,
    make: (rng) => {
      const n = pick(rng, [4, 5, 8, 10, 15])
      const tau = pick(rng, [0.02, 0.03, 0.04, 0.05])
      const payload = pick(rng, [700, 1100, 1300])
      const mbps = pick(rng, [12, 24, 54])
      const errors = pick(rng, [0.1, 0.2, 0.25])
      const phy = { kind: 'ofdm-g', mbps } as const
      const { sifs, difs, slot } = TIMING['11g']
      const data = frameUs(dataBytes(payload), phy)
      const ack = frameUs(ACK_BYTES, phy)
      const success = data + sifs + ack + difs
      const collision = data + difs
      const busy = 1 - (1 - tau) ** n
      const one = n * tau * (1 - tau) ** (n - 1)
      const ps = one / busy
      const idle = (1 - busy) * slot
      const mean = idle + one * success + busy * (1 - ps) * collision
      const s = (one * payload * 8) / mean
      const noisyMean =
        idle +
        one * (1 - errors) * success +
        (one * errors + busy * (1 - ps)) * collision
      const noisy = (one * (1 - errors) * payload * 8) / noisyMean
      return {
        statement: [
          `${String(n)} saturated stations use 802.11g at ${String(mbps)} Mbit/s with basic access. Each transmits in a slot with probability ${String(tau)}. Packets carry ${String(payload)} bytes, which with their headers last ${tn(data)} µs on the air. An ACK lasts ${tn(ack)} µs.`,
          `An idle slot lasts ${String(slot)} µs. A success holds the channel for the data frame, SIFS (${String(sifs)} µs), the ACK and DIFS (${String(difs)} µs). A collision holds it for the data frame and DIFS.`,
        ],
        parts: [
          {
            ask: 'What is the probability that at least one station transmits in a slot?',
            check: number(busy, ''),
            solution: [
              {
                do: 'One minus everybody silent.',
                eq: tex`P_{tr} = 1 - (1 - ${String(tau)})^{${String(n)}} = ${tn(busy, 4)}`,
              },
            ],
          },
          {
            ask: 'Given a transmission, what is the probability that nobody else transmits?',
            check: number(ps, ''),
            solution: [
              {
                do: 'Exactly one transmitting, divided by at least one.',
                eq: tex`P_s = \frac{${String(n)}\cdot ${String(tau)}\,(1 - ${String(tau)})^{${String(n - 1)}}}{${tn(busy, 4)}} = ${tn(ps, 4)}`,
              },
            ],
          },
          {
            ask: 'What is the total throughput?',
            check: number(s, 'Mbit/s'),
            solution: [
              {
                do: 'How long a success and a collision take.',
                eq: tex`T_s = ${tn(data)} + ${String(sifs)} + ${tn(ack)} + ${String(difs)} = ${tn(success)} \qquad T_c = ${tn(data)} + ${String(difs)} = ${tn(collision)}\ \mu\text{s}`,
              },
              {
                do: 'The mean slot, weighting the three things that can fill it.',
                eq: tex`\begin{aligned} E[T] &= ${tn(1 - busy, 4)}\cdot ${String(slot)} + ${tn(one, 4)}\cdot ${tn(success)} \\ &\quad + ${tn(busy - one, 4)}\cdot ${tn(collision)} = ${tn(mean)}\ \mu\text{s} \end{aligned}`,
              },
              {
                do: 'Mean payload per slot over mean slot.',
                eq: tex`S = \frac{${tn(one, 4)}\cdot ${String(payload * 8)}}{${tn(mean)}} = ${tn(s)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: `Noise now spoils ${tn(errors * 100)}% of the data frames that did not collide. They get no ACK and cost as much as a collision. What throughput remains?`,
            check: number(noisy, 'Mbit/s'),
            solution: [
              {
                do: 'Split the slots with a single sender into good ones and spoiled ones.',
                eq: tex`${tn(one, 4)}\cdot ${tn(1 - errors)} = ${tn(one * (1 - errors), 4)} \qquad ${tn(one, 4)}\cdot ${tn(errors)} = ${tn(one * errors, 4)}`,
              },
              {
                do: 'The spoiled ones move from $T_s$ to $T_c$.',
                eq: tex`\begin{aligned} E[T] &= ${tn(idle, 3)} + ${tn(one * (1 - errors), 4)}\cdot ${tn(success)} \\ &\quad + (${tn(one * errors, 4)} + ${tn(busy - one, 4)})\cdot ${tn(collision)} = ${tn(noisyMean)}\ \mu\text{s} \end{aligned}`,
              },
              {
                do: 'Only good frames deliver bits.',
                eq: tex`S = \frac{${tn(one * (1 - errors), 4)}\cdot ${String(payload * 8)}}{${tn(noisyMean)}} = ${tn(noisy)}\text{ Mbit/s}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'jain-window',
    unit: '/contention',
    title: 'Fairness through a sliding window',
    asks: 'Normalised size, two windows and the average',
    minutes: 8,
    make: (rng) => {
      const hosts = ['A', 'B', 'C']
      const normalised = pick(rng, [1, 2])
      const size = normalised * hosts.length
      const sequence = Array.from(
        { length: size + 3 },
        () => hosts[int(rng, 0, 2)] ?? 'A',
      ).join('')
      const rows = slidingJain(sequence, hosts, size)
      const first = rows[0]
      const last = rows.at(-1)
      const mean = rows.reduce((s, r) => s + r.index, 0) / rows.length
      const eq = (counts: ReadonlyArray<number>) =>
        tex`\frac{(${counts.join(' + ')})^2}{3\,(${counts.map((c) => `${String(c)}^2`).join(' + ')})} = ${tn(jain(counts), 3)}`
      return {
        statement: [
          `Three hosts, A, B and C, transmit in this order: **${sequence}**. Use the Jain index over a sliding window of normalised size ${String(normalised)}.`,
        ],
        parts: [
          {
            ask: 'How many packets does the window hold?',
            check: exact(size, 'packets'),
            solution: [
              {
                do: 'The normalised size counts packets per host.',
                eq: tex`${String(normalised)}\cdot 3 = ${String(size)}`,
              },
            ],
          },
          {
            ask: 'Index of the first window?',
            check: number(first?.index ?? 0, ''),
            solution: [
              {
                do: `The window ${first?.window ?? ''} has ${(first?.counts ?? []).join(', ')} packets from A, B and C.`,
                eq: eq(first?.counts ?? []),
              },
            ],
          },
          {
            ask: 'Index of the last window?',
            check: number(last?.index ?? 0, ''),
            solution: [
              {
                do: `The window ${last?.window ?? ''} has ${(last?.counts ?? []).join(', ')}.`,
                eq: eq(last?.counts ?? []),
              },
            ],
          },
          {
            ask: 'Average over all the windows?',
            check: number(mean, ''),
            solution: [
              {
                do: `There are ${String(rows.length)} windows: ${rows.map((r) => trim(r.index, 3)).join(', ')}.`,
                eq: tex`\bar F = ${tn(mean, 3)}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'wifi-theory',
    unit: '/contention',
    title: 'Wi-Fi in words',
    asks: 'Four short questions drawn from eleven',
    minutes: 8,
    make: (rng) => ({
      statement: ['Short answers, as on paper.'],
      parts: sample(rng, theory(rng), 4),
    }),
  },
]
