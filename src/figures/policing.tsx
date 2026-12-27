import { useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Legend, Readings } from '@/components/Figure.tsx'
import {
  VerdictLabel,
  VerdictLegend,
  VerdictMark,
} from '@/components/Verdict.tsx'
import {
  Actions,
  Button,
  Controls,
  Segmented,
  Slider,
} from '@/components/controls.tsx'
import { NumberField, TimesField } from '@/components/fields.tsx'
import {
  burstClasses,
  jumpingWindow,
  leakyBucket,
  nextArrival,
  shape,
  tokenBucket,
} from '@/domain/policing.ts'
import type { BucketParams, BucketStep } from '@/domain/policing.ts'
import { meanRate, peakRate, rateSegments } from '@/domain/rates.ts'
import { inkOn } from '@/lib/color.ts'
import { plural, tell, trim } from '@/lib/format.ts'
import { linear, ticks } from '@/lib/scale.ts'

const PACKETS = [
  { t: 0, size: 6000 },
  { t: 4, size: 6000 },
  { t: 6, size: 12000 },
  { t: 9, size: 3000 },
  { t: 16, size: 6000 },
]

/** Packets as areas: volume over the gap to the next one. */
export function RateFigure() {
  const [move, setMove] = useState(6)
  const packets = PACKETS.map((p, i) => (i === 2 ? { ...p, t: move } : p))
  const segments = rateSegments(packets)
  const peak = peakRate(packets)
  const mean = meanRate(packets)
  const top = 12
  return (
    <Figure title="Same bits, different gaps">
      <Canvas
        height={230}
        label={`Rate over time. Peak ${trim(peak / 1000)} Mbit/s, mean ${trim(mean / 1000)} Mbit/s.`}
      >
        {(w) => {
          const x = linear([0, 16], [44, w - 12])
          const y = linear([0, top], [190, 14])
          return (
            <>
              {ticks(top, 4).map((v) => (
                <g key={v}>
                  <line
                    x1={44}
                    x2={w - 12}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={36} y={y(v) + 5} textAnchor="end" className="soft">
                    {v}
                  </text>
                </g>
              ))}
              {segments.map((s) => (
                <rect
                  key={s.from}
                  x={x(s.from) + 1}
                  width={x(s.to) - x(s.from) - 2}
                  y={y(s.rate / 1000)}
                  height={190 - y(s.rate / 1000)}
                  fill={s.rate === peak ? 'var(--s2)' : 'var(--s1)'}
                  className="ease"
                />
              ))}
              <line
                x1={44}
                x2={w - 12}
                y1={y(mean / 1000)}
                y2={y(mean / 1000)}
                stroke="var(--ink)"
                strokeWidth="2"
              />
              {packets
                .filter((p) => p.t === move || Math.abs(x(p.t) - x(move)) > 24)
                .map((p) => (
                  <text
                    key={p.t}
                    x={x(p.t)}
                    y={209}
                    textAnchor="middle"
                    className="soft"
                  >
                    {p.t}
                  </text>
                ))}
              <text x={w - 12} y={226} textAnchor="end" className="soft">
                packet start, ms
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          {
            label: 'rate between two packet starts, Mbit/s',
            color: 'var(--s1)',
          },
          { label: 'peak', color: 'var(--s2)' },
          { label: 'mean', color: 'var(--ink)' },
        ]}
      />
      <Controls>
        <Slider
          label="Third packet starts at"
          value={move}
          min={4.5}
          max={8}
          step={0.5}
          format={(v) => `${trim(v)} ms`}
          onChange={setMove}
        />
      </Controls>
      <Readings
        items={[
          { label: 'Peak rate', value: `${trim(peak / 1000)} Mbit/s` },
          { label: 'Mean rate', value: `${trim(mean / 1000)} Mbit/s` },
          { label: 'Peak over mean', value: trim(peak / mean) },
        ]}
      />
    </Figure>
  )
}

function BucketPlot({
  name,
  steps,
  params,
  until,
}: {
  readonly name: string
  readonly steps: ReadonlyArray<BucketStep>
  readonly params: BucketParams
  readonly until: number
}) {
  const { increment, limit } = params
  const top = Math.max(limit + increment, ...steps.map((s) => s.found)) * 1.08
  return (
    <Canvas
      height={232}
      label={`${name}: bucket level over time with tolerance ${trim(limit)} ms.`}
    >
      {(w) => {
        const x = linear([0, until], [48, w - 14])
        const y = linear([0, top], [180, 24])
        const passed = steps.filter((s) => s.verdict !== 'discarded')
        const path = passed
          .map((s, i) => {
            const from = Math.max(0, s.found)
            const next = passed[i + 1]?.t ?? until
            const empty = Math.min(next, s.t + s.level)
            return `${i === 0 ? 'M' : 'L'}${String(x(s.t))} ${String(y(from))}V${String(y(s.level))}L${String(x(empty))} ${String(y(Math.max(0, s.level - (empty - s.t))))}H${String(x(next))}`
          })
          .join('')
        return (
          <>
            <text x={0} y={13} className="strong">
              {name}
            </text>
            <rect
              x={48}
              width={w - 62}
              y={y(limit)}
              height={y(0) - y(limit)}
              fill="var(--tol)"
              opacity="0.16"
              className="ease"
            />
            {ticks(top, 4).map((v) => (
              <g key={v}>
                <line
                  x1={48}
                  x2={w - 14}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="var(--line)"
                />
                <text x={40} y={y(v) + 5} textAnchor="end" className="soft">
                  {v}
                </text>
              </g>
            ))}
            <line
              x1={48}
              x2={w - 14}
              y1={y(limit)}
              y2={y(limit)}
              stroke="var(--tol)"
              strokeWidth="2"
            />
            <path
              d={path}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <text x={w - 16} y={y(limit) - 6} textAnchor="end" className="halo">
              L = {trim(limit)}
            </text>
            {steps.map((s) => (
              <VerdictMark
                key={s.t}
                verdict={s.verdict}
                x={x(s.t)}
                y={y(Math.max(0, s.found))}
              />
            ))}
            {steps
              .filter((s, i) => {
                const wide = (t: number) => trim(t, 4).length * 8
                const before = steps[i - 1]?.t
                return (
                  before === undefined ||
                  x(s.t) - x(before) > (wide(s.t) + wide(before)) / 2 + 6
                )
              })
              .map((s) => (
                <text
                  key={s.t}
                  x={x(s.t)}
                  y={203}
                  textAnchor="middle"
                  className="soft"
                >
                  {trim(s.t, 4)}
                </text>
              ))}
            <text x={w - 14} y={224} textAnchor="end" className="soft">
              arrival, ms
            </text>
          </>
        )
      }}
    </Canvas>
  )
}

const cell = 'border-b border-line py-1.5 pr-4'

/** The table to write on paper, one packet per row. */
function BucketTable({
  steps,
  limit,
  second,
  secondLimit,
}: {
  readonly steps: ReadonlyArray<BucketStep>
  readonly limit: number
  readonly second: ReadonlyArray<BucketStep> | undefined
  readonly secondLimit: number
}) {
  return (
    <div
      className="scroll-x"
      tabIndex={0}
      role="region"
      aria-label="Packet by packet"
    >
      <table className="num w-full border-collapse text-[1rem]">
        <thead>
          <tr className="text-left">
            {[
              'Arrival',
              "Finds X'",
              'Verdict',
              'Leaves X',
              'LCT',
              ...(second === undefined
                ? []
                : [
                    "Sustained X'",
                    'Verdict',
                    'Leaves X',
                    'LCT',
                    'Passes both',
                  ]),
            ].map((h, i) => (
              <th
                key={`${h}${String(i)}`}
                className="border-b-2 border-ink py-1.5 pr-4 font-semibold"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {steps.map((s, i) => {
            const other = second?.[i]
            return (
              <tr key={s.t}>
                <td className={cell}>{trim(s.t, 4)}</td>
                <td className={cell}>{tell(s.found, [0, limit])}</td>
                <td className={cell}>
                  <VerdictLabel verdict={s.verdict} />
                </td>
                <td className={cell}>{trim(s.level, 4)}</td>
                <td className={cell}>{trim(s.lct, 4)}</td>
                {other === undefined ? null : (
                  <>
                    <td className={cell}>
                      {tell(other.found, [0, secondLimit])}
                    </td>
                    <td className={cell}>
                      <VerdictLabel verdict={other.verdict} />
                    </td>
                    <td className={cell}>{trim(other.level, 4)}</td>
                    <td className={cell}>{trim(other.lct, 4)}</td>
                    <td className={`${cell} font-semibold`}>
                      {s.verdict !== 'discarded' &&
                      other.verdict !== 'discarded'
                        ? 'yes'
                        : 'no'}
                    </td>
                  </>
                )}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

const START = [0, 3, 6, 8, 9, 10, 20]

/** Leaky bucket for any arrival list, alone or paired with a sustained one. */
export function BucketFigure({ dual = false }: { readonly dual?: boolean }) {
  const [times, setTimes] = useState<Array<number>>(START)
  const [peak, setPeak] = useState<BucketParams>({ increment: 4, limit: 3 })
  const [slow, setSlow] = useState<BucketParams>({ increment: 6, limit: 10 })
  const [shown, setShown] = useState(START.length)
  const steps = leakyBucket(times, peak.increment, peak.limit).slice(0, shown)
  const second = dual
    ? leakyBucket(times, slow.increment, slow.limit).slice(0, shown)
    : undefined
  const next = nextArrival(steps, peak.limit)
  const until = Math.max((times.at(-1) ?? 0) * 1.08, next.regularAfter, 1)
  const others =
    second === undefined ? undefined : nextArrival(second, slow.limit)
  const from = Math.max(next.toleratedFrom, others?.toleratedFrom ?? 0)
  const after = Math.max(next.regularAfter, others?.regularAfter ?? 0)
  return (
    <Figure
      title={
        dual
          ? 'Two buckets, one packet stream'
          : 'The bucket judges each packet'
      }
    >
      <VerdictLegend />
      <BucketPlot
        name={dual ? "Peak-rate bucket, X' in ms" : "Bucket level X' in ms"}
        steps={steps}
        params={peak}
        until={until}
      />
      {second === undefined ? null : (
        <BucketPlot
          name="Sustained-rate bucket, X' in ms"
          steps={second}
          params={slow}
          until={until}
        />
      )}
      <Actions>
        <Button
          primary
          onClick={() => {
            setShown(shown >= times.length ? 1 : shown + 1)
          }}
        >
          {shown >= times.length
            ? 'Replay from the first packet'
            : 'Next packet'}
        </Button>
        {shown < times.length ? (
          <Button
            onClick={() => {
              setShown(times.length)
            }}
          >
            Show all
          </Button>
        ) : null}
      </Actions>
      <BucketTable
        steps={steps}
        limit={peak.limit}
        second={second}
        secondLimit={slow.limit}
      />
      <TimesField
        label="Arrival times"
        unit="ms"
        value={times}
        onChange={(t) => {
          setTimes(t)
          setShown(t.length)
        }}
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <NumberField
          label={dual ? 'Peak I' : 'Increment I'}
          unit="ms"
          min={0.01}
          value={peak.increment}
          onChange={(increment) => {
            setPeak({ ...peak, increment })
          }}
        />
        <NumberField
          label={dual ? 'Peak L' : 'Tolerance L'}
          unit="ms"
          value={peak.limit}
          onChange={(limit) => {
            setPeak({ ...peak, limit })
          }}
        />
        {dual ? (
          <>
            <NumberField
              label="Sustained I"
              unit="ms"
              min={0.01}
              value={slow.increment}
              onChange={(increment) => {
                setSlow({ ...slow, increment })
              }}
            />
            <NumberField
              label="Sustained L"
              unit="ms"
              value={slow.limit}
              onChange={(limit) => {
                setSlow({ ...slow, limit })
              }}
            />
          </>
        ) : null}
      </div>
      <Readings
        items={[
          {
            label: 'Next packet accepted from',
            value: `${trim(from, 6)} ms`,
            tone: 'tol',
          },
          {
            label: dual ? 'Regular in both after' : 'Regular after',
            value: `${trim(after, 6)} ms`,
            tone: 'ok',
          },
        ]}
      />
    </Figure>
  )
}

const WINDOW_PACKETS = [
  { t: 2, size: 4 },
  { t: 7, size: 3 },
  { t: 12, size: 5 },
  { t: 16, size: 5 },
  { t: 22, size: 4 },
  { t: 41, size: 7 },
]

/** Each window as a column that can spill into the next one. */
export function WindowFigure() {
  const [quota, setQuota] = useState(8)
  const [tolerance, setTolerance] = useState(4)
  const length = 10
  const steps = jumpingWindow(WINDOW_PACKETS, length, quota, tolerance)
  const count = 5
  const top = 14
  return (
    <Figure
      title="A quota per window, and a debt"
      note="Packets arrive at 2, 7, 12, 16, 22 and 41 ms. Windows last 10 ms and sizes are in kbit."
    >
      <Legend
        items={[
          { label: 'regular', color: 'var(--ok)' },
          { label: 'tolerated', color: 'var(--tol)' },
          { label: 'discarded', color: 'var(--bad)', outline: 'solid' },
          {
            label: 'debt from the window before',
            color: 'var(--edge)',
            outline: 'dashed',
          },
        ]}
      />
      <Canvas
        height={250}
        label={steps
          .map(
            (s) =>
              `${String(s.t)} ms, ${String(s.size)} kbit${s.debt > 0 ? ` after a debt of ${trim(s.debt)}` : ''}: ${s.verdict}`,
          )
          .join('. ')}
      >
        {(w) => {
          const x = linear([0, count], [36, w - 8])
          const y = linear([0, top], [200, 12])
          const column = x(1) - x(0)
          return (
            <>
              <line
                x1={36}
                x2={w - 8}
                y1={y(0)}
                y2={y(0)}
                stroke="var(--edge)"
              />
              {[
                { v: quota, c: 'var(--ink)' },
                { v: quota + tolerance, c: 'var(--tol)' },
              ]
                .slice(0, tolerance > 0 ? 2 : 1)
                .map((l) => (
                  <g key={l.c}>
                    <line
                      x1={36}
                      x2={w - 8}
                      y1={y(l.v)}
                      y2={y(l.v)}
                      stroke={l.c}
                      strokeWidth="2"
                    />
                    <text x={30} y={y(l.v) + 5} textAnchor="end">
                      {trim(l.v)}
                    </text>
                  </g>
                ))}
              {Array.from({ length: count }, (_, k) => {
                const inside = steps.filter((s) => s.window === k)
                const debt = inside[0]?.debt ?? 0
                return (
                  <g key={k}>
                    <line
                      x1={x(k)}
                      x2={x(k)}
                      y1={12}
                      y2={206}
                      stroke="var(--line)"
                    />
                    <text x={x(k)} y={222} textAnchor="middle" className="soft">
                      {k * length}
                    </text>
                    {debt > 0 ? (
                      <>
                        <rect
                          x={x(k) + column / 2 - 20}
                          width={40}
                          y={y(debt)}
                          height={y(0) - y(debt)}
                          fill="none"
                          stroke="var(--edge)"
                          strokeDasharray="4 3"
                        />
                        <text
                          x={x(k) + column / 2}
                          y={(y(debt) + y(0)) / 2 + 5}
                          textAnchor="middle"
                        >
                          {trim(debt)}
                        </text>
                      </>
                    ) : null}
                    {inside.map((s, i) => (
                      <g
                        key={s.t}
                        transform={`translate(${String(44 * inside.slice(0, i).filter((o) => o.verdict === 'discarded').length)} 0)`}
                      >
                        <rect
                          x={x(k) + column / 2 - 20}
                          width={40}
                          y={y(s.used + s.size) + 1}
                          height={y(0) - y(s.size) - 2}
                          rx={3}
                          fill={
                            s.verdict === 'regular'
                              ? 'var(--ok)'
                              : s.verdict === 'tolerated'
                                ? 'var(--tol)'
                                : 'none'
                          }
                          stroke={
                            s.verdict === 'discarded' ? 'var(--bad)' : 'none'
                          }
                          strokeWidth="2"
                          className="ease"
                        />
                        <text
                          x={x(k) + column / 2}
                          y={y(s.used + s.size / 2) + 5}
                          textAnchor="middle"
                          className="strong"
                          style={{
                            fill:
                              s.verdict === 'regular'
                                ? inkOn('var(--ok)')
                                : s.verdict === 'tolerated'
                                  ? inkOn('var(--tol)')
                                  : 'var(--ink)',
                          }}
                        >
                          {s.size}
                        </text>
                      </g>
                    ))}
                  </g>
                )
              })}
              <line
                x1={x(count)}
                x2={x(count)}
                y1={12}
                y2={206}
                stroke="var(--line)"
              />
              <text x={w - 2} y={222} textAnchor="end" className="soft">
                {count * length}
              </text>
              <text x={w - 2} y={242} textAnchor="end" className="soft">
                time, ms
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label="Quota per window"
          value={quota}
          min={5}
          max={9}
          format={(v) => `${String(v)} kbit`}
          onChange={setQuota}
        />
        <Slider
          label="Tolerance"
          value={tolerance}
          min={0}
          max={5}
          format={(v) => `${String(v)} kbit`}
          onChange={setTolerance}
        />
      </Controls>
      <Readings
        items={[
          {
            label: 'Accepted',
            value: `${String(steps.filter((s) => s.verdict !== 'discarded').length)} of ${String(steps.length)} packets`,
          },
          {
            label: 'Contracted rate',
            value: `${trim(quota / length)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

const BURST = [0, 1, 2, 3, 4, 12, 13].map((t) => ({ t, size: 1.5 }))

export function TokenFigure() {
  const [rate, setRate] = useState(0.5)
  const [depth, setDepth] = useState(3)
  const [waits, setWaits] = useState(false)
  const shaped = waits ? (shape(BURST, rate, depth) ?? []) : []
  const steps = waits
    ? shaped.map((s) => ({ ...s, at: s.leaves, pass: true }))
    : tokenBucket(BURST, rate, depth).map((s) => ({ ...s, at: s.t }))
  const lastOut = Math.max(...steps.filter((s) => s.pass).map((s) => s.at))
  const until = Math.max(16, lastOut * 1.06)
  const delay = Math.max(0, ...steps.map((s) => s.at - s.t))
  return (
    <Figure
      title="Tokens are saved-up permission"
      note="Seven packets of 1500 bytes arrive at 0, 1, 2, 3, 4, 12 and 13 ms. Tokens are counted in kilobytes."
    >
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <li>
          <VerdictLabel verdict="regular" name="Leaves at once" />
        </li>
        <li>
          {waits ? (
            <VerdictLabel verdict="tolerated" name="Leaves after waiting" />
          ) : (
            <VerdictLabel verdict="discarded" />
          )}
        </li>
      </ul>
      <Canvas
        height={220}
        label={
          waits
            ? `Token bucket level. Packets leave at ${steps.map((s) => trim(s.at, 1)).join(', ')} ms.`
            : `Token bucket level. ${String(steps.filter((s) => s.pass).length)} of 7 packets pass.`
        }
      >
        {(w) => {
          const x = linear([0, until], [36, w - 10])
          const y = linear([0, 6], [180, 14])
          const path = steps
            .map((s, i) => {
              const next = steps[i + 1]?.at ?? until
              const full = Math.min(next, s.at + (depth - s.left) / rate)
              return `${i === 0 ? 'M' : 'L'}${String(x(s.at))} ${String(y(s.tokens))}V${String(y(s.left))}L${String(x(full))} ${String(y(Math.min(depth, s.left + rate * (full - s.at))))}H${String(x(next))}`
            })
            .join('')
          return (
            <>
              {[0, 2, 4, 6].map((v) => (
                <g key={v}>
                  <line
                    x1={36}
                    x2={w - 10}
                    y1={y(v)}
                    y2={y(v)}
                    stroke="var(--line)"
                  />
                  <text x={28} y={y(v) + 5} textAnchor="end" className="soft">
                    {v}
                  </text>
                </g>
              ))}
              <path
                d={path}
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {steps.map((s) => (
                <VerdictMark
                  key={s.t}
                  verdict={
                    !s.pass
                      ? 'discarded'
                      : s.at > s.t + 1e-9
                        ? 'tolerated'
                        : 'regular'
                  }
                  x={x(s.at)}
                  y={y(s.tokens)}
                />
              ))}
              {ticks(until, 8)
                .filter((t) => x(t) < w - 20)
                .map((t) => (
                  <text
                    key={t}
                    x={x(t)}
                    y={200}
                    textAnchor="middle"
                    className="soft"
                  >
                    {t}
                  </text>
                ))}
              <text x={w - 10} y={216} textAnchor="end" className="soft">
                time, ms
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label="Token rate r"
          value={rate}
          min={0.1}
          max={1.5}
          step={0.1}
          format={(v) => `${trim(v * 8, 1)} Mbit/s`}
          onChange={setRate}
        />
        <Slider
          label="Bucket depth b"
          value={depth}
          min={1.5}
          max={6}
          step={0.5}
          format={(v) => `${trim(v, 1)} kB`}
          onChange={setDepth}
        />
        <Segmented
          label="A packet short of tokens"
          value={waits ? 'waits' : 'dropped'}
          options={[
            { value: 'dropped', label: 'Is discarded' },
            { value: 'waits', label: 'Waits its turn' },
          ]}
          onChange={(v) => {
            setWaits(v === 'waits')
          }}
        />
      </Controls>
      <Readings
        items={[
          waits
            ? { label: 'Longest wait', value: `${trim(delay)} ms` }
            : {
                label: 'Accepted',
                value: `${String(steps.filter((s) => s.pass).length)} of 7 packets`,
              },
          ...(waits
            ? [{ label: 'Last one leaves at', value: `${trim(lastOut)} ms` }]
            : []),
          {
            label: 'Longest burst at once',
            value: plural(Math.floor(depth / 1.5 + 1e-9), 'packet'),
          },
        ]}
      />
    </Figure>
  )
}

export function BurstFigure() {
  const [cir, setCir] = useState(4)
  const [size, setSize] = useState(1.5)
  const interval = 6
  const committed = cir * interval
  const excess = 12
  const access = 10
  const frames = Array.from(
    { length: Math.floor((access * interval) / (size * 8)) },
    () => size * 8,
  )
  const classes = burstClasses(frames, committed, excess)
  const names = {
    committed: { label: 'inside Bc', color: 'var(--ok)' },
    marked: { label: 'marked, inside Be', color: 'var(--tol)' },
    dropped: { label: 'dropped', color: 'var(--bad)' },
  } as const
  const count = (k: keyof typeof names) =>
    classes.filter((c) => c.result === k).length
  return (
    <Figure title="One burst climbing at line rate">
      <Canvas
        height={260}
        label={`${String(count('committed'))} frames committed, ${String(count('marked'))} marked, ${String(count('dropped'))} dropped.`}
      >
        {(w) => {
          const x = linear([0, interval], [44, w - 12])
          const y = linear([0, 60], [214, 12])
          return (
            <>
              {[committed, committed + excess].map((v, i) => (
                <g key={v}>
                  <line
                    x1={44}
                    x2={w - 12}
                    y1={y(v)}
                    y2={y(v)}
                    stroke={i === 0 ? 'var(--ok)' : 'var(--tol)'}
                    strokeWidth="2"
                  />
                  <text x={36} y={y(v) + 5} textAnchor="end">
                    {trim(v)}
                  </text>
                </g>
              ))}
              <line
                x1={x(0)}
                y1={y(0)}
                x2={x(interval)}
                y2={y(committed)}
                stroke="var(--edge)"
                strokeWidth="2"
              />
              {classes.map((c, i) => {
                const start = (i * c.size) / access
                const before = c.total - (c.result === 'dropped' ? 0 : c.size)
                const from = c.result === 'dropped' ? c.total : before
                return (
                  <line
                    key={start}
                    x1={x(start) + 1}
                    x2={x(start + c.size / access) - 1}
                    y1={y(from)}
                    y2={y(c.result === 'dropped' ? c.total : c.total)}
                    stroke={names[c.result].color}
                    strokeWidth="6"
                    strokeLinecap="butt"
                    {...(c.result === 'dropped'
                      ? { strokeDasharray: '4 4' }
                      : {})}
                  />
                )
              })}
              <line
                x1={44}
                x2={w - 12}
                y1={y(0)}
                y2={y(0)}
                stroke="var(--edge)"
              />
              {[0, 2, 4, 6].map((t) => (
                <text
                  key={t}
                  x={x(t)}
                  y={234}
                  textAnchor={t === 6 ? 'end' : 'middle'}
                  className="soft"
                >
                  {t}
                </text>
              ))}
              <text x={w - 12} y={252} textAnchor="end" className="soft">
                time, ms
              </text>
              <text x={44} y={252} className="soft">
                kbit accepted
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend items={Object.values(names)} />
      <Controls>
        <Slider
          label="Committed rate CIR"
          value={cir}
          min={2}
          max={6}
          format={(v) => `${String(v)} Mbit/s`}
          onChange={setCir}
        />
        <Segmented
          label="Frame size"
          value={size}
          options={[
            { value: 0.5, label: '500 bytes' },
            { value: 1, label: '1000 bytes' },
            { value: 1.5, label: '1500 bytes' },
          ]}
          onChange={setSize}
        />
      </Controls>
      <Readings
        items={[
          { label: 'Bc', value: `${trim(committed)} kbit` },
          {
            label: 'Committed',
            value: plural(count('committed'), 'frame'),
            tone: 'ok',
          },
          {
            label: 'Marked',
            value: plural(count('marked'), 'frame'),
            tone: 'tol',
          },
          {
            label: 'Dropped',
            value: plural(count('dropped'), 'frame'),
            tone: 'bad',
          },
        ]}
      />
    </Figure>
  )
}
