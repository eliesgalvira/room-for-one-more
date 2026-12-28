import {
  burstClasses,
  dualBucket,
  jumpingWindow,
  leakyBucket,
  nextArrival,
  shape,
  tokenBucket,
  toleranceForAll,
} from '@/domain/policing.ts'
import { meanRate, peakRate } from '@/domain/rates.ts'
import { int, pick } from '@/domain/rng.ts'
import type { Rng } from '@/domain/rng.ts'
import { list, tn, trim } from '@/lib/format.ts'
import { exact, number, until } from './types.ts'
import type { Drill, SolutionStep } from './types.ts'

const tex = String.raw

function arrivals(rng: Rng, count: number, longest: number): Array<number> {
  const times = [0]
  while (times.length < count) {
    times.push((times.at(-1) ?? 0) + int(rng, 1, longest))
  }
  return times
}

const labels = (times: ReadonlyArray<number>) =>
  times.map((t) => `${trim(t)} ms`)

const discardedAt = (steps: ReadonlyArray<{ verdict: string }>) =>
  steps.flatMap((s, i) => (s.verdict === 'discarded' ? [i] : []))

function bucketTrace(
  times: ReadonlyArray<number>,
  increment: number,
  limit: number,
): Array<SolutionStep> {
  let lct = times[0] ?? 0
  let level = 0
  return leakyBucket(times, increment, limit).map((s) => {
    const eq = tex`X' = ${tn(level)} - (${tn(s.t)} - ${tn(lct)}) = ${tn(s.found)}`
    const verdict =
      s.verdict === 'regular'
        ? `$X' < 0$, regular. Reset $X = I = ${tn(increment)}$, LCT $= ${tn(s.lct)}$.`
        : s.verdict === 'tolerated'
          ? tex`$0 \le X' \le L = ${tn(limit)}$, tolerated. Set $X = ${tn(s.level)}$, LCT $= ${tn(s.lct)}$.`
          : tex`$X' > L = ${tn(limit)}$, discarded. $X$ and LCT stay unchanged.`
    lct = s.lct
    level = s.level
    return { do: `**${trim(s.t)} ms.** ${verdict}`, eq }
  })
}

export const policingDrills: ReadonlyArray<Drill> = [
  {
    id: 'one-bucket',
    unit: '/policing',
    title: 'Single leaky bucket',
    asks: 'Increment, discarded packets, next accepted and regular times',
    minutes: 10,
    make: (rng) => {
      const bytes = pick(rng, [500, 1000, 1500])
      const { increment, limit, times } = until(
        () => ({
          // Only rates that print without rounding.
          increment: pick(rng, bytes === 1500 ? [4, 5, 6, 8] : [4, 5, 8]),
          limit: int(rng, 1, 9),
          times: arrivals(rng, 7, 6),
        }),
        (p) => {
          const steps = leakyBucket(p.times, p.increment, p.limit)
          const verdicts = steps.map((s) => s.verdict)
          const next = nextArrival(steps, p.limit)
          return (
            verdicts.includes('discarded') &&
            verdicts.includes('regular') &&
            verdicts.filter((v) => v === 'tolerated').length > 1 &&
            next.toleratedFrom > (p.times.at(-1) ?? 0)
          )
        },
      )
      const rate = (bytes * 8) / 1000 / increment
      const steps = leakyBucket(times, increment, limit)
      const next = nextArrival(steps, limit)
      const last = steps.at(-1)
      return {
        statement: [
          `A customer contracts ${trim(rate, 3)} Mbit/s and sends packets of ${String(bytes)} bytes. The access node polices them with a leaky bucket whose tolerance is ${String(limit)} ms.`,
          `Packets arrive at ${list(times)} ms.`,
        ],
        parts: [
          {
            ask: 'What is the increment $I$?',
            check: exact(increment, 'ms'),
            solution: [
              {
                do: 'Divide packet size in bits by the contracted rate.',
                eq: tex`I = \frac{${String(bytes)}\cdot 8}{${tn(rate, 3)}\cdot 10^6} = ${tn(increment)}\text{ ms}`,
              },
            ],
          },
          {
            ask: 'Which packets are discarded?',
            check: {
              kind: 'multi',
              options: labels(times),
              correct: discardedAt(steps),
            },
            solution: bucketTrace(times, increment, limit),
          },
          {
            ask: 'What is the earliest time the next packet would be accepted?',
            check: exact(next.toleratedFrom, 'ms'),
            solution: [
              {
                do: "Solve $X' = L$ using the last accepted packet.",
                eq: tex`t = \text{LCT} + X - L = ${tn(last?.lct ?? 0)} + ${tn(last?.level ?? 0)} - ${tn(limit)} = ${tn(next.toleratedFrom)}\text{ ms}`,
              },
            ],
          },
          {
            ask: 'After what time would the next packet be regular?',
            check: exact(next.regularAfter, 'ms'),
            solution: [
              {
                do: "A packet is regular only when $X' < 0$, strictly after the bucket empties.",
                eq: tex`t > \text{LCT} + X = ${tn(next.regularAfter)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'enough-tolerance',
    unit: '/policing',
    title: 'Minimum tolerance to pass all packets',
    asks: 'Peak and mean rate, strict policing, minimum tolerance L',
    minutes: 10,
    make: (rng) => {
      const { increment, times } = until(
        () => ({
          increment: pick(rng, [4, 5, 8]),
          times: arrivals(rng, 7, 7),
        }),
        (p) => {
          const strict = leakyBucket(p.times, p.increment, 0)
          const open = leakyBucket(p.times, p.increment, 1e6)
          const need = toleranceForAll(p.times, p.increment)
          return (
            strict.filter((s) => s.verdict === 'discarded').length > 1 &&
            strict.filter((s) => s.verdict === 'discarded').length < 5 &&
            // The worst packet is not simply the last one.
            open.at(-1)?.found !== need
          )
        },
      )
      const bits = 8000
      const packets = times.map((t) => ({ t, size: bits }))
      const strict = leakyBucket(times, increment, 0)
      const open = leakyBucket(times, increment, 1e6)
      const need = toleranceForAll(times, increment)
      const worst = open.find((s) => s.found === need)
      const gap = bits / peakRate(packets)
      const total = times.at(-1) ?? 1
      return {
        statement: [
          `A customer contracts a constant ${trim(bits / 1000 / increment)} Mbit/s and sends packets of 1000 bytes, which arrive at ${list(times)} ms.`,
        ],
        parts: [
          {
            ask: 'What is the peak rate of the flow?',
            check: number(peakRate(packets) / 1000, 'Mbit/s'),
            solution: [
              {
                do: 'Divide one packet by the shortest inter-arrival gap.',
                eq: tex`\frac{8\text{ kbit}}{${tn(gap)}\text{ ms}} = ${tn(peakRate(packets) / 1000)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the mean rate?',
            check: number(meanRate(packets) / 1000, 'Mbit/s'),
            solution: [
              {
                do: 'Exclude the last packet and divide by the total duration.',
                eq: tex`\frac{6\cdot 8}{${String(total)}} = ${tn(meanRate(packets) / 1000)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'With zero tolerance ($L = 0$), which packets are discarded?',
            check: {
              kind: 'multi',
              options: labels(times),
              correct: discardedAt(strict),
            },
            solution: [
              {
                do: 'Compute the increment $I$.',
                eq: tex`I = \frac{8}{${tn(bits / 1000 / increment)}} = ${String(increment)}\text{ ms}`,
              },
              ...bucketTrace(times, increment, 0),
            ],
          },
          {
            ask: 'What is the smallest tolerance $L$ that accepts every packet?',
            check: exact(need, 'ms'),
            solution: [
              {
                do: `Trace the bucket accepting all packets unconditionally. The $X'$ values are ${list(open.map((s) => trim(s.found)))}.`,
              },
              {
                do: `Take the maximum $X'$, reached by the packet at ${String(worst?.t ?? 0)} ms.`,
                eq: tex`L = \max X' = ${tn(need)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'two-buckets',
    unit: '/policing',
    title: 'Dual leaky bucket (peak and sustained)',
    asks: 'Two increments, combined verdicts, next accepted arrival',
    minutes: 15,
    make: (rng) => {
      const kbit = 12
      const p = until(
        () => {
          const a = pick(rng, [2, 3, 4])
          return {
            a,
            la: pick(rng, [0, 0.5, 1, 2]),
            b: a + pick(rng, [2, 3, 4]),
            lb: int(rng, 6, 14),
            times: arrivals(rng, 8, 5),
          }
        },
        ({ a, la, b, lb, times }) => {
          // 12/7 does not print exactly, and the rounding could turn a verdict.
          if (b === 7) {
            return false
          }
          const x = leakyBucket(times, a, la)
          const y = leakyBucket(times, b, lb)
          const onlyX = x.some(
            (s, i) =>
              s.verdict === 'discarded' && y[i]?.verdict !== 'discarded',
          )
          const onlyY = y.some(
            (s, i) =>
              s.verdict === 'discarded' && x[i]?.verdict !== 'discarded',
          )
          return onlyX && onlyY
        },
      )
      const peak = leakyBucket(p.times, p.a, p.la)
      const slow = leakyBucket(p.times, p.b, p.lb)
      const both = dualBucket(
        p.times,
        { increment: p.a, limit: p.la },
        { increment: p.b, limit: p.lb },
      )
      const nx = nextArrival(peak, p.la)
      const ny = nextArrival(slow, p.lb)
      const from = Math.max(nx.toleratedFrom, ny.toleratedFrom)
      return {
        statement: [
          `A contract sets a peak rate of ${trim(kbit / p.a)} Mbit/s with ${trim(p.la)} ms of tolerance, and a sustained rate of ${trim(kbit / p.b)} Mbit/s with ${String(p.lb)} ms of tolerance. Packets have 1500 bytes.`,
          `Two leaky buckets work side by side, each with its own memory. A packet has to pass both. Arrivals: ${list(p.times)} ms.`,
        ],
        parts: [
          {
            ask: 'What is the peak-bucket increment $I_p$?',
            check: exact(p.a, 'ms'),
            solution: [
              {
                do: 'Divide 12 000 bits by the peak rate.',
                eq: tex`I_p = \frac{12\,000}{${tn(kbit / p.a)}\cdot10^6} = ${tn(p.a)}\text{ ms}`,
              },
            ],
          },
          {
            ask: 'What is the sustained-bucket increment $I_s$?',
            check: exact(p.b, 'ms'),
            solution: [
              {
                do: 'Divide 12 000 bits by the sustained rate.',
                eq: tex`I_s = \frac{12\,000}{${tn(kbit / p.b)}\cdot10^6} = ${tn(p.b)}\text{ ms}`,
              },
            ],
          },
          {
            ask: 'Which packets are discarded?',
            check: {
              kind: 'multi',
              options: labels(p.times),
              correct: both.flatMap((s, i) => (s.pass ? [] : [i])),
            },
            solution: [
              { do: 'Trace the **peak-rate** bucket independently.' },
              ...bucketTrace(p.times, p.a, p.la),
              { do: 'Trace the **sustained-rate** bucket independently.' },
              ...bucketTrace(p.times, p.b, p.lb),
              {
                do: `Packets accepted by both buckets: ${list(both.filter((s) => s.pass).map((s) => s.t))} ms.`,
              },
            ],
          },
          {
            ask: 'What is the earliest time the next packet would be accepted?',
            check: exact(from, 'ms'),
            solution: [
              {
                do: `The peak bucket accepts from ${trim(nx.toleratedFrom)} ms and the sustained bucket from ${trim(ny.toleratedFrom)} ms. Both must accept, so take the later time.`,
                eq: tex`t = \max(${tn(nx.toleratedFrom)},\ ${tn(ny.toleratedFrom)}) = ${tn(from)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'jumping-window',
    unit: '/policing',
    title: 'Jumping window with debt',
    asks: 'Contracted rate, verdicts, debt carried forward',
    minutes: 9,
    make: (rng) => {
      const make = () => {
        const times = arrivals(rng, 6, 12)
        return {
          length: pick(rng, [10, 20]),
          quota: pick(rng, [300, 400, 500]),
          tolerance: pick(rng, [100, 200]),
          packets: times.map((t) => ({ t, size: int(rng, 1, 4) * 100 })),
        }
      }
      const p = until(make, ({ length, quota, tolerance, packets }) => {
        const v = jumpingWindow(packets, length, quota, tolerance)
        return (
          v.some((s) => s.verdict === 'discarded') &&
          v.some((s) => s.verdict === 'tolerated') &&
          v.some((s) => s.debt > 0)
        )
      })
      const steps = jumpingWindow(p.packets, p.length, p.quota, p.tolerance)
      const indebted = steps.find((s) => s.debt > 0)
      const k = indebted?.window ?? 1
      return {
        statement: [
          `A jumping window of ${String(p.length)} ms starts at 0. Each window has a quota of ${String(p.quota)} bits and a tolerance of ${String(p.tolerance)} bits. Accepted bits above the quota carry over as debt to the next window. Discarded packets add no debt.`,
        ],
        table: {
          caption: 'Arrivals',
          head: ['Time, ms', 'Size, bits'],
          rows: p.packets.map((x) => [String(x.t), String(x.size)]),
        },
        parts: [
          {
            ask: 'What average rate does the contract allow?',
            check: exact(p.quota / p.length, 'kbit/s'),
            solution: [
              {
                do: 'Divide the quota by the window length.',
                eq: tex`r = \frac{${String(p.quota)}}{${String(p.length)}\text{ ms}} = ${tn(p.quota / p.length)}\text{ kbit/s}`,
              },
            ],
          },
          {
            ask: 'Which packets are discarded?',
            check: {
              kind: 'multi',
              options: labels(p.packets.map((x) => x.t)),
              correct: discardedAt(steps),
            },
            solution: steps.map((s) => ({
              do: `**${String(s.t)} ms**, window ${String(s.window + 1)}${s.debt > 0 ? `, which began with ${String(s.debt)} bits of debt` : ''}: ${s.verdict}.`,
              eq: tex`${String(s.used)} + ${String(s.size)} = ${String(s.used + s.size)}\ ${
                s.verdict === 'regular'
                  ? tex`\le ${String(p.quota)}`
                  : s.verdict === 'tolerated'
                    ? tex`\le ${String(p.quota + p.tolerance)}`
                    : tex`> ${String(p.quota + p.tolerance)}`
              }`,
            })),
          },
          {
            ask: `How much debt does the window from ${String(k * p.length)} to ${String((k + 1) * p.length)} ms start with?`,
            check: exact(indebted?.debt ?? 0, 'bits'),
            solution: [
              {
                do: 'Subtract the quota from the bits accepted in the previous window.',
                eq: tex`${String((indebted?.debt ?? 0) + p.quota)} - ${String(p.quota)} = ${String(indebted?.debt ?? 0)}\text{ bits}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'token-bucket',
    unit: '/policing',
    title: 'Token bucket policer',
    asks: 'Discarded packets and remaining tokens',
    minutes: 7,
    make: (rng) => {
      const p = until(
        () => ({
          rate: pick(rng, [100, 200, 250]),
          depth: pick(rng, [1500, 2000, 3000]),
          packets: arrivals(rng, 6, 5).map((t) => ({
            t,
            size: pick(rng, [500, 1000, 1500]),
          })),
        }),
        ({ rate, depth, packets }) => {
          const drops = tokenBucket(packets, rate, depth).filter((s) => !s.pass)
          return drops.length > 0 && drops.length < 4
        },
      )
      const steps = tokenBucket(p.packets, p.rate, p.depth)
      const last = steps.at(-1)
      return {
        statement: [
          `A token bucket holds up to ${String(p.depth)} bytes and starts full. Tokens arrive at ${trim((p.rate * 8) / 1000)} Mbit/s, which is ${String(p.rate)} bytes per millisecond. A packet passes only if the bucket holds as many bytes as the packet.`,
        ],
        table: {
          caption: 'Arrivals',
          head: ['Time, ms', 'Size, bytes'],
          rows: p.packets.map((x) => [String(x.t), String(x.size)]),
        },
        parts: [
          {
            ask: 'Which packets are discarded?',
            check: {
              kind: 'multi',
              options: labels(p.packets.map((x) => x.t)),
              correct: steps.flatMap((s, i) => (s.pass ? [] : [i])),
            },
            solution: steps.map((s) => ({
              do: `**${String(s.t)} ms.** The bucket holds ${trim(s.tokens)} bytes and the packet needs ${String(s.size)}. ${s.pass ? `It passes and leaves ${trim(s.left)}.` : 'It is discarded and takes nothing.'}`,
            })),
          },
          {
            ask: 'How many bytes of tokens remain right after the last packet?',
            check: exact(last?.left ?? 0, 'bytes'),
            solution: [
              {
                do: `The last line above ends with ${trim(last?.left ?? 0)} bytes.`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'shaping',
    unit: '/policing',
    title: 'Token bucket shaper',
    asks: 'Departure times, maximum delay, maximum packet size',
    minutes: 9,
    make: (rng) => {
      const p = until(
        () => ({
          rate: pick(rng, [125, 250, 500]),
          depth: pick(rng, [1500, 2000]),
          packets: arrivals(rng, 5, 5).map((t) => ({
            t,
            size: pick(rng, [500, 1000, 1500]),
          })),
        }),
        ({ rate, depth, packets }) => {
          const steps = shape(packets, rate, depth) ?? []
          const late = steps.filter((s) => s.leaves > s.t)
          return (
            late.length > 1 &&
            late.length < 5 &&
            steps.some((s, i) => i > 0 && s.t < (steps[i - 1]?.leaves ?? 0))
          )
        },
      )
      const steps = shape(p.packets, p.rate, p.depth) ?? []
      const last = steps.at(-1)
      const longest = Math.max(...steps.map((s) => s.leaves - s.t))
      const slowest = steps.find((s) => s.leaves - s.t === longest)
      return {
        statement: [
          `A router shapes its traffic to ${trim((p.rate * 8) / 1000)} Mbit/s with a token bucket of ${String(p.depth)} bytes that starts full. Tokens arrive at ${String(p.rate)} bytes per millisecond.`,
          'A packet that finds too few tokens waits for them, and those behind wait for it. Ignore the time a packet takes on the line.',
        ],
        table: {
          caption: 'Arrivals',
          head: ['Time, ms', 'Size, bytes'],
          rows: p.packets.map((x) => [String(x.t), String(x.size)]),
        },
        parts: [
          {
            ask: 'When does the last packet leave?',
            check: exact(last?.leaves ?? 0, 'ms'),
            solution: steps.map((s, i) => {
              const before = steps[i - 1]
              const head = Math.max(s.t, before?.leaves ?? 0)
              const ready =
                before === undefined
                  ? p.depth
                  : Math.min(
                      p.depth,
                      before.left + p.rate * (head - before.leaves),
                    )
              const queue =
                head > s.t
                  ? `It waits behind the previous one until ${trim(head)} ms. `
                  : ''
              return {
                do: `**${String(s.t)} ms.** ${queue}There are ${trim(ready)} tokens for ${String(s.size)} bytes. ${s.leaves > head ? `${trim(s.size - ready)} are missing, which takes ${trim(s.leaves - head)} ms more. It leaves at ${trim(s.leaves)} ms with the bucket empty.` : `It leaves at ${trim(s.leaves)} ms and ${trim(s.left)} remain.`}`,
              }
            }),
          },
          {
            ask: 'What is the maximum queueing delay?',
            check: exact(longest, 'ms'),
            solution: [
              {
                do: 'Take the largest difference between departure and arrival.',
                eq: tex`${tn(slowest?.leaves ?? 0)} - ${tn(slowest?.t ?? 0)} = ${tn(longest)}\text{ ms}`,
              },
            ],
          },
          {
            ask: `What is the largest packet this shaper can send?`,
            check: exact(p.depth, 'bytes'),
            solution: [
              {
                do: 'The bucket never holds more than its depth $b$, so any larger packet can never accumulate enough tokens.',
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'committed-burst',
    unit: '/policing',
    title: 'Committed and excess burst',
    asks: 'Bc, Be, committed, marked, and dropped frames',
    minutes: 9,
    make: (rng) => {
      const p = until(
        () => ({
          cir: pick(rng, [2, 3, 4, 5]),
          eir: pick(rng, [1, 2, 3]),
          tc: pick(rng, [10, 20]),
          line: pick(rng, [10, 20]),
          bytes: pick(rng, [500, 1000, 1500]),
        }),
        ({ cir, eir, tc, line, bytes }) =>
          line > cir + eir + (bytes * 8) / 1000 / tc,
      )
      const kbit = (p.bytes * 8) / 1000
      const bc = p.cir * p.tc
      const be = p.eir * p.tc
      const total = Math.floor((p.line * p.tc) / kbit)
      const classes = burstClasses(
        Array.from({ length: total }, () => kbit),
        bc,
        be,
      )
      const n = (r: string) => classes.filter((c) => c.result === r).length
      const committed = n('committed')
      const marked = n('marked')
      return {
        statement: [
          `A service offers CIR ${String(p.cir)} Mbit/s and EIR ${String(p.eir)} Mbit/s, measured over intervals of ${String(p.tc)} ms. The access line runs at ${String(p.line)} Mbit/s.`,
          `The customer sends frames of ${String(p.bytes)} bytes back to back for one whole interval. A frame that would take the total above a limit does not fit under it.`,
        ],
        parts: [
          {
            ask: 'What is the committed burst $B_c$?',
            check: exact(bc, 'kbit'),
            solution: [
              {
                do: 'Multiply CIR by $T_c$.',
                eq: tex`B_c = ${String(p.cir)}\cdot ${String(p.tc)} = ${String(bc)}\text{ kbit}`,
              },
            ],
          },
          {
            ask: 'What is the excess burst $B_e$?',
            check: exact(be, 'kbit'),
            solution: [
              {
                do: 'Multiply EIR by $T_c$.',
                eq: tex`B_e = ${String(p.eir)}\cdot ${String(p.tc)} = ${String(be)}\text{ kbit}`,
              },
            ],
          },
          {
            ask: 'How many frames fit inside the committed burst?',
            check: number(committed, 'frames', 0),
            solution: [
              {
                do: 'Count whole frames up to $B_c$.',
                eq: tex`\left\lfloor \frac{${String(bc)}}{${tn(kbit)}} \right\rfloor = ${String(committed)}`,
              },
            ],
          },
          {
            ask: 'How many frames are marked discard-eligible?',
            check: number(marked, 'frames', 0),
            solution: [
              {
                do: 'Count whole frames up to $B_c + B_e$ and subtract the committed ones.',
                eq: tex`\left\lfloor \frac{${String(bc + be)}}{${tn(kbit)}} \right\rfloor - ${String(committed)} = ${String(marked)}`,
              },
            ],
          },
          {
            ask: 'When does the first dropped frame start?',
            check: number(((committed + marked) * kbit) / p.line, 'ms'),
            solution: [
              {
                do: `${String(committed + marked)} frames precede it, each taking ${trim(kbit / p.line, 3)} ms at the access-line rate.`,
                eq: tex`${String(committed + marked)}\cdot\frac{${tn(kbit)}}{${String(p.line)}} = ${tn(((committed + marked) * kbit) / p.line, 3)}\text{ ms}`,
              },
            ],
          },
        ],
      }
    },
  },
  {
    id: 'admission',
    unit: '/policing',
    title: 'Multiplexing gain and admission control',
    asks: 'Peak rate, mean rate, multiplexing gain, CAC limits',
    minutes: 9,
    make: (rng) => {
      const link = pick(rng, [155, 622, 1000])
      const burst = int(rng, 2, 5) * 100
      const on = pick(rng, [20, 25, 40, 50])
      const period = on * pick(rng, [3, 4, 5])
      const peak = burst / on
      const mean = burst / period
      const other = { peak: pick(rng, [8, 10, 12]), mean: pick(rng, [2, 3, 4]) }
      const count = pick(rng, [5, 10])
      const gain = (count * (peak + other.peak)) / (count * (mean + other.mean))
      const byPeak = Math.floor(link / peak + 1e-9)
      const byMean = Math.floor(link / mean + 1e-9)
      return {
        statement: [
          `A camera sends a picture of ${String(burst)} kbit every ${String(period)} ms. Its packets leave evenly spread over the first ${String(on)} ms and then it is silent.`,
          `It shares a ${String(link)} Mbit/s link with voice gateways that peak at ${String(other.peak)} Mbit/s and average ${String(other.mean)} Mbit/s.`,
        ],
        parts: [
          {
            ask: 'What is the peak rate of one camera?',
            check: number(peak, 'Mbit/s'),
            solution: [
              {
                do: 'Divide the frame size by the active sending interval.',
                eq: tex`\frac{${String(burst)}}{${String(on)}} = ${tn(peak)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: 'What is the mean rate of one camera?',
            check: number(mean, 'Mbit/s'),
            solution: [
              {
                do: 'Divide the frame size by the full period.',
                eq: tex`\frac{${String(burst)}}{${String(period)}} = ${tn(mean, 3)}\text{ Mbit/s}`,
              },
            ],
          },
          {
            ask: `What is the multiplexing gain for ${String(count)} cameras and ${String(count)} gateways?`,
            check: number(gain, ''),
            solution: [
              {
                do: 'Divide the sum of peak rates by the sum of mean rates.',
                eq: tex`G = \frac{${String(count)}(${tn(peak)} + ${String(other.peak)})}{${String(count)}(${tn(mean, 3)} + ${String(other.mean)})} = ${tn(gain)}`,
              },
            ],
          },
          {
            ask: 'How many cameras fit alone under peak-rate admission?',
            check: number(byPeak, 'cameras', 0),
            solution: [
              {
                do: 'Divide link capacity by the peak rate and round down. No loss can occur.',
                eq: tex`\left\lfloor \frac{${String(link)}\cdot ${String(on)}}{${String(burst)}} \right\rfloor = ${String(byPeak)}`,
              },
            ],
          },
          {
            ask: 'How many fit under mean-rate admission?',
            check: number(byMean, 'cameras', 0),
            solution: [
              {
                do: 'Keep the exact fraction until the end so rounding does not shift the integer count. More cameras fit, with queues and possible loss when bursts overlap.',
                eq: tex`\left\lfloor \frac{${String(link)}\cdot ${String(period)}}{${String(burst)}} \right\rfloor = ${String(byMean)}`,
              },
            ],
          },
        ],
      }
    },
  },
]
