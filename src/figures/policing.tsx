import { useId, useState } from 'react'
import { Canvas } from '@/components/Canvas.tsx'
import { Figure, Legend, Readings } from '@/components/Figure.tsx'
import {
  VerdictLabel,
  VerdictLegend,
  VerdictMark,
  VerdictTag,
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
import type { BucketParams, BucketStep, Verdict } from '@/domain/policing.ts'
import { meanRate, peakRate, rateSegments } from '@/domain/rates.ts'
import { inkOn } from '@/lib/color.ts'
import { plural, tell, trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { linear, ticks } from '@/lib/scale.ts'

const PACKETS = [
  { t: 0, size: 6000 },
  { t: 4, size: 6000 },
  { t: 6, size: 12000 },
  { t: 9, size: 3000 },
  { t: 16, size: 6000 },
]

function verdictName(
  verdict: Verdict,
  t: (ca: string, es: string, en: string) => string,
): string {
  return verdict === 'regular'
    ? t('regular', 'regular', 'regular')
    : verdict === 'tolerated'
      ? t('tolerat', 'tolerado', 'tolerated')
      : t('descartat', 'descartado', 'discarded')
}

/** Packets as areas: volume over the gap to the next one. */
export function RateFigure() {
  const { t } = useLocale()
  const [move, setMove] = useState(6)
  const packets = PACKETS.map((p, i) => (i === 2 ? { ...p, t: move } : p))
  const segments = rateSegments(packets)
  const peak = peakRate(packets)
  const mean = meanRate(packets)
  const top = 12
  return (
    <Figure
      title={t(
        'Velocitat de pic i mitjana',
        'Velocidad de pico y media',
        'Peak and mean rate',
      )}
    >
      <Canvas
        height={230}
        label={t(
          `Velocitat al llarg del temps. Pic ${trim(peak / 1000)} Mbit/s, mitjana ${trim(mean / 1000)} Mbit/s.`,
          `Velocidad a lo largo del tiempo. Pico ${trim(peak / 1000)} Mbit/s, media ${trim(mean / 1000)} Mbit/s.`,
          `Rate over time. Peak ${trim(peak / 1000)} Mbit/s, mean ${trim(mean / 1000)} Mbit/s.`,
        )}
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
                {t(
                  'inici paquet, ms',
                  'inicio paquete, ms',
                  'packet start, ms',
                )}
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend
        items={[
          {
            label: t(
              "velocitat d'interval (Mbit/s)",
              'velocidad de intervalo (Mbit/s)',
              'interval rate (Mbit/s)',
            ),
            color: 'var(--s1)',
          },
          { label: t('pic', 'pico', 'peak'), color: 'var(--s2)' },
          { label: t('mitjana', 'media', 'mean'), color: 'var(--ink)' },
        ]}
      />
      <Controls>
        <Slider
          label={t(
            'Arribada del 3r paquet',
            'Llegada del 3.er paquete',
            '3rd packet arrival',
          )}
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
          {
            label: t('Velocitat de pic', 'Velocidad de pico', 'Peak rate'),
            value: `${trim(peak / 1000)} Mbit/s`,
          },
          {
            label: t('Velocitat mitjana', 'Velocidad media', 'Mean rate'),
            value: `${trim(mean / 1000)} Mbit/s`,
          },
          {
            label: t('Pic / mitjana', 'Pico / media', 'Peak / mean'),
            value: trim(peak / mean),
          },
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
  active,
}: {
  readonly name: string
  readonly steps: ReadonlyArray<BucketStep>
  readonly params: BucketParams
  readonly until: number
  readonly active?: BucketStep | undefined
}) {
  const { t } = useLocale()
  const { increment, limit } = params
  const top = Math.max(limit + increment, ...steps.map((s) => s.found)) * 1.08
  return (
    <Canvas
      height={232}
      label={t(
        `${name}: nivell de la galleda al llarg del temps amb tolerància ${trim(limit)} ms.`,
        `${name}: nivel de la cubeta a lo largo del tiempo con tolerancia ${trim(limit)} ms.`,
        `${name}: bucket level over time with tolerance ${trim(limit)} ms.`,
      )}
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
                <text x={37} y={y(v) + 5} textAnchor="end" className="soft">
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
            {active === undefined ? null : (
              <circle
                cx={x(active.t)}
                cy={y(Math.max(0, active.found))}
                r="10"
                fill="none"
                stroke="var(--ink)"
                strokeWidth="2"
              />
            )}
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
                const wide = (t0: number) => trim(t0, 4).length * 8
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
              {t('arribada, ms', 'llegada, ms', 'arrival, ms')}
            </text>
          </>
        )
      }}
    </Canvas>
  )
}

const VERDICTS = ['regular', 'tolerated', 'discarded'] as const

const VERDICT_STROKE = {
  regular: 'var(--ok)',
  tolerated: 'var(--tol)',
  discarded: 'var(--bad)',
} as const

/** Space kept for each line of text in the flow, and inside its boxes. */
const LINE = 20
const PAD = 12

interface Box {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

interface FlowLayout {
  readonly wide: boolean
  readonly height: number
  readonly memory: Box
  readonly arrival: Box
  readonly branches: Readonly<Record<Verdict, Box>>
}

const boxHeight = (lines: number) => lines * LINE + 18

/** Three columns when they fit, one under the other when they do not. */
function flowLayout(width: number, active: Verdict): FlowLayout {
  const wide = width >= 540
  const tall = (v: Verdict) => boxHeight(v === active ? 5.5 : 3)
  if (wide) {
    const col = (width - 25 - 2 * 16) / 3
    const at = (i: number) => 24 + i * (col + 16)
    const head = boxHeight(3)
    const branch = (v: Verdict, i: number): Box => ({
      x: at(i),
      y: head + 68,
      w: col,
      h: tall(v),
    })
    return {
      wide,
      height: head + 68 + boxHeight(5.5) + 22,
      memory: { x: 24, y: 1, w: col - 24, h: head },
      arrival: { x: at(1), y: 1, w: 2 * col + 16, h: head },
      branches: {
        regular: branch('regular', 0),
        tolerated: branch('tolerated', 1),
        discarded: branch('discarded', 2),
      },
    }
  }
  const memory = { x: 1, y: 1, w: width - 21, h: boxHeight(2) }
  const arrival = { ...memory, y: memory.h + 27, h: boxHeight(3) }
  const under = (above: Box, v: Verdict): Box => ({
    x: 25,
    y: above.y + above.h + 36,
    w: width - 45,
    h: tall(v),
  })
  const regular = under(arrival, 'regular')
  const tolerated = under(regular, 'tolerated')
  const discarded = under(tolerated, 'discarded')
  return {
    wide,
    height: discarded.y + discarded.h + 1,
    memory,
    arrival,
    branches: { regular, tolerated, discarded },
  }
}

/** The first text that fits in `room` pixels, else the last one. */
function fit(room: number, ...texts: ReadonlyArray<string>): string {
  const wide = (s: string) =>
    [...s].reduce((sum, c) => sum + (c === ' ' ? 3.5 : 8), 0)
  return texts.find((s) => wide(s) <= room) ?? texts.at(-1) ?? ''
}

function FlowBox({
  box,
  stroke = 'var(--ink)',
  on = true,
}: {
  readonly box: Box
  readonly stroke?: string
  readonly on?: boolean
}) {
  return (
    <rect
      x={box.x}
      y={box.y}
      width={box.w}
      height={box.h}
      rx="6"
      fill={on ? 'var(--raised)' : 'none'}
      stroke={on ? stroke : 'var(--edge)'}
      strokeWidth={on ? 2 : 1}
    />
  )
}

function Wire({ d, on = true }: { readonly d: string; readonly on?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={on ? 'var(--ink)' : 'var(--edge)'}
      strokeWidth={on ? 2 : 1}
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  )
}

const HEAD = {
  down: 'm-5-6 5 6 5-6',
  right: 'm-6-5 6 5-6 5',
  left: 'm6-5-6 5 6 5',
}

/** The path of one packet through the algorithm, back to the stored state. */
function BucketFlow({
  step,
  params,
}: {
  readonly step: BucketStep
  readonly params: BucketParams
}) {
  const { t } = useLocale()
  const { before, verdict } = step
  const at = trim(step.t, 4)
  const found = tell(step.found, [0, params.limit])
  const limit = trim(params.limit, 9)
  const level = trim(step.level, 4)
  const leaves = t('Deixa', 'Deja', 'Leaves')
  const arrives = t(
    'Arriba paquet a t',
    'Llega paquete en t',
    'Packet arrives at t',
  )
  const branches: Readonly<
    Record<
      Verdict,
      {
        readonly when: string
        readonly test: string
        readonly level: string
        readonly lct: string
        readonly sum: string
      }
    >
  > = {
    regular: {
      when: "X' < 0",
      test: `${found} < 0`,
      level: 'X = I',
      lct: 'LCT = t',
      sum: `X = ${level}`,
    },
    tolerated: {
      when: "0 ≤ X' ≤ L",
      test: `0 ≤ ${found} ≤ ${limit}`,
      level: "X = X' + I",
      lct: 'LCT = t',
      sum: `X = ${found} + ${trim(params.increment, 4)} = ${level}`,
    },
    discarded: {
      when: "X' > L",
      test: `${found} > ${limit}`,
      level: 'X = X',
      lct: t('LCT sense canvis', 'LCT sin cambios', 'LCT unchanged'),
      sum: `X = ${level}`,
    },
  }
  return (
    <Canvas
      height={(w) => flowLayout(w, verdict).height}
      label={`t = ${at}: X' = ${found}, ${verdictName(verdict, t)}, X = ${level}, LCT = ${trim(step.lct, 4)}`}
    >
      {(w) => {
        const {
          wide,
          height,
          memory,
          arrival,
          branches: boxes,
        } = flowLayout(w, verdict)
        const row = (box: Box, line: number) => box.y + 24 + line * LINE
        const middle = memory.y + memory.h / 2
        const enter = (b: Box) =>
          wide
            ? `M${String(boxes.tolerated.x + 19)} ${String(arrival.y + arrival.h)}v18H${String(b.x + 19)}V${String(b.y - 2)}${HEAD.down}`
            : `M10 ${String(arrival.y + arrival.h)}V${String(b.y + 19)}H${String(b.x - 2)}${HEAD.right}`
        const back = (b: Box) =>
          wide
            ? `M${String(b.x + 19)} ${String(b.y + b.h)}V${String(height - 3)}H5V${String(middle)}H${String(memory.x - 2)}${HEAD.right}`
            : `M${String(b.x + b.w)} ${String(b.y + 19)}H${String(w - 5)}V${String(middle)}H${String(memory.x + memory.w + 2)}${HEAD.left}`
        return (
          <>
            {[...VERDICTS.filter((v) => v !== verdict), verdict].map((v) => (
              <g key={v}>
                <Wire d={enter(boxes[v])} on={v === verdict} />
                <Wire d={back(boxes[v])} on={v === verdict} />
              </g>
            ))}
            <Wire
              d={
                wide
                  ? `M${String(memory.x + memory.w)} ${String(middle)}H${String(arrival.x - 2)}${HEAD.right}`
                  : `M20 ${String(memory.y + memory.h)}V${String(arrival.y - 2)}${HEAD.down}`
              }
            />
            <FlowBox box={memory} />
            <text x={memory.x + PAD} y={row(memory, 0)} className="strong">
              {t('Memòria', 'Memoria', 'Memory')}
            </text>
            <text x={memory.x + PAD} y={row(memory, 1)}>
              X = {trim(before.level, 4)}
            </text>
            <text
              x={memory.x + (wide ? PAD : memory.w / 2)}
              y={row(memory, wide ? 2 : 1)}
            >
              LCT = {trim(before.lct, 4)}
            </text>
            <FlowBox box={arrival} />
            <text x={arrival.x + PAD} y={row(arrival, 0)} className="strong">
              {fit(arrival.w - 2 * PAD, `${arrives} = ${at}`, `t = ${at}`)}
            </text>
            <text x={arrival.x + PAD} y={row(arrival, 1)}>
              {t('Troba', 'Encuentra', 'Finds')} X' = X − (t − LCT)
            </text>
            <text x={arrival.x + PAD} y={row(arrival, 2)} className="strong">
              {fit(
                arrival.w - 2 * PAD,
                `X' = ${trim(before.level, 4)} − (${at} − ${trim(before.lct, 4)}) = ${found}`,
                `X' = ${found}`,
              )}
            </text>
            {VERDICTS.map((v) => {
              const on = v === verdict
              const box = boxes[v]
              const branch = branches[v]
              const x = box.x + PAD
              const tone = on ? undefined : 'soft'
              return (
                <g key={v}>
                  <FlowBox box={box} on={on} stroke={VERDICT_STROKE[v]} />
                  <text
                    x={wide ? box.x + 30 : box.x}
                    y={box.y - (wide ? 30 : 9)}
                    className={tone}
                  >
                    {branch.when}
                  </text>
                  <VerdictTag verdict={v} x={box.x + 19} y={row(box, 0)} />
                  <text x={x} y={row(box, 1)} className={tone}>
                    {leaves} {branch.level}
                  </text>
                  <text x={x} y={row(box, 2)} className={tone}>
                    {branch.lct}
                  </text>
                  {on ? (
                    <>
                      <text
                        x={box.x + (wide ? 30 : 84)}
                        y={box.y - (wide ? 11 : 9)}
                        className="strong"
                      >
                        {fit(box.w - (wide ? 30 : 84), branch.test, '')}
                      </text>
                      <line
                        x1={x}
                        x2={box.x + box.w - PAD}
                        y1={row(box, 2) + 11}
                        y2={row(box, 2) + 11}
                        stroke="var(--line)"
                      />
                      <text x={x} y={row(box, 3.5)} className="strong">
                        {fit(box.w - 2 * PAD, branch.sum, `X = ${level}`)}
                      </text>
                      <text x={x} y={row(box, 4.5)} className="strong">
                        LCT = {trim(step.lct, 4)}
                      </text>
                    </>
                  ) : null}
                </g>
              )
            })}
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
  active,
  onPick,
}: {
  readonly steps: ReadonlyArray<BucketStep>
  readonly limit: number
  readonly second: ReadonlyArray<BucketStep> | undefined
  readonly secondLimit: number
  /** Row under inspection. Without it the rows cannot be picked. */
  readonly active: number | undefined
  readonly onPick: (index: number) => void
}) {
  const { t } = useLocale()
  const group = useId()
  const arrivalHead = t('Arribada', 'Llegada', 'Arrival')
  const verdictHead = t('Veredicte', 'Veredicto', 'Verdict')
  const leavesHead = t('Deixa X', 'Deja X', 'Leaves X')
  return (
    <div
      className="scroll-x"
      tabIndex={0}
      role="region"
      aria-label={t('Paquet a paquet', 'Paquete a paquete', 'Packet by packet')}
    >
      <table className="num w-full border-collapse text-[1rem]">
        <thead>
          <tr className="text-left">
            {[
              arrivalHead,
              t("Troba X'", "Encuentra X'", "Finds X'"),
              verdictHead,
              leavesHead,
              'LCT',
              ...(second === undefined
                ? []
                : [
                    t("Sostinguda X'", "Sostenida X'", "Sustained X'"),
                    verdictHead,
                    leavesHead,
                    'LCT',
                    t('Passa totes dues', 'Pasa ambas', 'Passes both'),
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
              <tr
                key={s.t}
                className={
                  active === undefined
                    ? undefined
                    : 'cursor-pointer hover:bg-raised has-checked:bg-raised'
                }
                onClick={
                  active === undefined
                    ? undefined
                    : () => {
                        onPick(i)
                      }
                }
              >
                <td className={cell}>
                  {active === undefined ? (
                    trim(s.t, 4)
                  ) : (
                    <label className="relative ml-1.25 inline-block min-w-9 cursor-pointer rounded-md border border-edge px-2 text-center has-checked:border-brand has-checked:bg-brand has-checked:font-semibold has-checked:text-[#14181d] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-link">
                      <input
                        type="radio"
                        name={group}
                        className="sr-only"
                        aria-label={`${arrivalHead} ${trim(s.t, 4)} ms`}
                        checked={i === active}
                        onChange={() => {
                          onPick(i)
                        }}
                      />
                      {trim(s.t, 4)}
                    </label>
                  )}
                </td>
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
                        ? t('sí', 'sí', 'yes')
                        : t('no', 'no', 'no')}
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
  const { t } = useLocale()
  const [times, setTimes] = useState<Array<number>>(START)
  const [peak, setPeak] = useState<BucketParams>({ increment: 4, limit: 3 })
  const [slow, setSlow] = useState<BucketParams>({ increment: 6, limit: 10 })
  const [shown, setShown] = useState(START.length)
  const [picked, setPicked] = useState(START.length - 1)
  const show = (count: number) => {
    setShown(count)
    setPicked(count - 1)
  }
  const steps = leakyBucket(times, peak.increment, peak.limit).slice(0, shown)
  const active = dual ? undefined : steps[picked]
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
          ? t('Doble leaky bucket', 'Doble leaky bucket', 'Dual leaky bucket')
          : t(
              'Leaky bucket simple',
              'Leaky bucket simple',
              'Single leaky bucket',
            )
      }
    >
      <VerdictLegend />
      <BucketPlot
        name={
          dual
            ? t(
                "Galleda de pic, X' (ms)",
                "Cubeta de pico, X' (ms)",
                "Peak bucket, X' (ms)",
              )
            : t(
                "Nivell galleda, X' (ms)",
                "Nivel cubeta, X' (ms)",
                "Bucket level, X' (ms)",
              )
        }
        steps={steps}
        params={peak}
        until={until}
        active={active}
      />
      {second === undefined ? null : (
        <BucketPlot
          name={t(
            "Galleda sostinguda, X' (ms)",
            "Cubeta sostenida, X' (ms)",
            "Sustained bucket, X' (ms)",
          )}
          steps={second}
          params={slow}
          until={until}
        />
      )}
      <Actions>
        <Button
          primary
          onClick={() => {
            show(shown >= times.length ? 1 : shown + 1)
          }}
        >
          {shown >= times.length
            ? t('Repeteix', 'Repetir', 'Replay')
            : t('Paquet següent', 'Siguiente paquete', 'Next packet')}
        </Button>
        {shown < times.length ? (
          <Button
            onClick={() => {
              show(times.length)
            }}
          >
            {t("Mostra'ls tots", 'Mostrar todos', 'Show all')}
          </Button>
        ) : null}
      </Actions>
      {active === undefined ? null : <BucketFlow step={active} params={peak} />}
      <BucketTable
        steps={steps}
        limit={peak.limit}
        second={second}
        secondLimit={slow.limit}
        active={dual ? undefined : picked}
        onPick={setPicked}
      />
      <TimesField
        label={t(
          "Instants d'arribada",
          'Instantes de llegada',
          'Arrival times',
        )}
        unit="ms"
        value={times}
        onChange={(nextTimes) => {
          setTimes(nextTimes)
          show(nextTimes.length)
        }}
      />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <NumberField
          label={
            dual
              ? t('Pic I', 'Pico I', 'Peak I')
              : t('Increment I', 'Incremento I', 'Increment I')
          }
          unit="ms"
          min={0.01}
          value={peak.increment}
          onChange={(increment) => {
            setPeak({ ...peak, increment })
          }}
        />
        <NumberField
          label={
            dual
              ? t('Pic L', 'Pico L', 'Peak L')
              : t('Tolerància L', 'Tolerancia L', 'Tolerance L')
          }
          unit="ms"
          value={peak.limit}
          onChange={(limit) => {
            setPeak({ ...peak, limit })
          }}
        />
        {dual ? (
          <>
            <NumberField
              label={t('Sostinguda I', 'Sostenida I', 'Sustained I')}
              unit="ms"
              min={0.01}
              value={slow.increment}
              onChange={(increment) => {
                setSlow({ ...slow, increment })
              }}
            />
            <NumberField
              label={t('Sostinguda L', 'Sostenida L', 'Sustained L')}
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
            label: t(
              'Següent acceptat des de',
              'Siguiente aceptado desde',
              'Next accepted from',
            ),
            value: `${trim(from, 6)} ms`,
            tone: 'tol',
          },
          {
            label: dual
              ? t(
                  'Regular en totes dues després de',
                  'Regular en ambas después de',
                  'Regular in both after',
                )
              : t('Regular després de', 'Regular después de', 'Regular after'),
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
  const { t } = useLocale()
  const [quota, setQuota] = useState(8)
  const [tolerance, setTolerance] = useState(4)
  const length = 10
  const steps = jumpingWindow(WINDOW_PACKETS, length, quota, tolerance)
  const count = 5
  const top = 14
  const accepted = steps.filter((s) => s.verdict !== 'discarded').length
  return (
    <Figure
      title={t('Finestra saltant', 'Ventana saltante', 'Jumping window')}
      note={t(
        'Arribades a 2, 7, 12, 16, 22 i 41 ms; finestres de 10 ms; mides en kbit.',
        'Llegadas en 2, 7, 12, 16, 22 y 41 ms; ventanas de 10 ms; tamaños en kbit.',
        'Arrivals at 2, 7, 12, 16, 22, and 41 ms; 10 ms windows; sizes in kbit.',
      )}
    >
      <Legend
        items={[
          { label: t('regular', 'regular', 'regular'), color: 'var(--ok)' },
          { label: t('tolerat', 'tolerado', 'tolerated'), color: 'var(--tol)' },
          {
            label: t('descartat', 'descartado', 'discarded'),
            color: 'var(--bad)',
            outline: 'solid',
          },
          {
            label: t('deute arrossegat', 'deuda arrastrada', 'carried debt'),
            color: 'var(--edge)',
            outline: 'dashed',
          },
        ]}
      />
      <Canvas
        height={250}
        label={steps
          .map((s) =>
            t(
              `${String(s.t)} ms, ${String(s.size)} kbit${s.debt > 0 ? ` després d'un deute de ${trim(s.debt)}` : ''}: ${verdictName(s.verdict, t)}`,
              `${String(s.t)} ms, ${String(s.size)} kbit${s.debt > 0 ? ` tras una deuda de ${trim(s.debt)}` : ''}: ${verdictName(s.verdict, t)}`,
              `${String(s.t)} ms, ${String(s.size)} kbit${s.debt > 0 ? ` after a debt of ${trim(s.debt)}` : ''}: ${verdictName(s.verdict, t)}`,
            ),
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
                {t('temps, ms', 'tiempo, ms', 'time, ms')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label={t(
            'Quota per finestra',
            'Cuota por ventana',
            'Quota per window',
          )}
          value={quota}
          min={5}
          max={9}
          format={(v) => `${String(v)} kbit`}
          onChange={setQuota}
        />
        <Slider
          label={t('Tolerància', 'Tolerancia', 'Tolerance')}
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
            label: t('Acceptats', 'Aceptados', 'Accepted'),
            value: t(
              `${String(accepted)} de ${String(steps.length)} paquets`,
              `${String(accepted)} de ${String(steps.length)} paquetes`,
              `${String(accepted)} of ${String(steps.length)} packets`,
            ),
          },
          {
            label: t(
              'Velocitat contractada',
              'Velocidad contratada',
              'Contracted rate',
            ),
            value: `${trim(quota / length)} Mbit/s`,
          },
        ]}
      />
    </Figure>
  )
}

const BURST = [0, 1, 2, 3, 4, 12, 13].map((t) => ({ t, size: 1.5 }))

export function TokenFigure() {
  const { t } = useLocale()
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
  const passed = steps.filter((s) => s.pass).length
  return (
    <Figure
      title={t('Galleda de fitxes', 'Cubeta de fichas', 'Token bucket')}
      note={t(
        'Set paquets de 1500 bytes que arriben a 0, 1, 2, 3, 4, 12 i 13 ms. Fitxes en kB.',
        'Siete paquetes de 1500 bytes que llegan en 0, 1, 2, 3, 4, 12 y 13 ms. Fichas en kB.',
        'Seven 1500-byte packets arriving at 0, 1, 2, 3, 4, 12, and 13 ms. Tokens in kB.',
      )}
    >
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
        <li>
          <VerdictLabel
            verdict="regular"
            name={t(
              'Enviat immediatament',
              'Enviado de inmediato',
              'Sent immediately',
            )}
          />
        </li>
        <li>
          {waits ? (
            <VerdictLabel
              verdict="tolerated"
              name={t(
                "Enviat després d'esperar",
                'Enviado tras esperar',
                'Sent after waiting',
              )}
            />
          ) : (
            <VerdictLabel verdict="discarded" />
          )}
        </li>
      </ul>
      <Canvas
        height={220}
        label={
          waits
            ? t(
                `Nivell del token bucket. Els paquets surten a ${steps.map((s) => trim(s.at, 1)).join(', ')} ms.`,
                `Nivel del token bucket. Los paquetes salen en ${steps.map((s) => trim(s.at, 1)).join(', ')} ms.`,
                `Token bucket level. Packets leave at ${steps.map((s) => trim(s.at, 1)).join(', ')} ms.`,
              )
            : t(
                `Nivell del token bucket. Passen ${String(passed)} de 7 paquets.`,
                `Nivel del token bucket. Pasan ${String(passed)} de 7 paquetes.`,
                `Token bucket level. ${String(passed)} of 7 packets pass.`,
              )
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
                .filter((tick) => x(tick) < w - 20)
                .map((tick) => (
                  <text
                    key={tick}
                    x={x(tick)}
                    y={200}
                    textAnchor="middle"
                    className="soft"
                  >
                    {tick}
                  </text>
                ))}
              <text x={w - 10} y={216} textAnchor="end" className="soft">
                {t('temps, ms', 'tiempo, ms', 'time, ms')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Controls>
        <Slider
          label={t(
            'Velocitat de fitxes r',
            'Velocidad de fichas r',
            'Token rate r',
          )}
          value={rate}
          min={0.1}
          max={1.5}
          step={0.1}
          format={(v) => `${trim(v * 8, 1)} Mbit/s`}
          onChange={setRate}
        />
        <Slider
          label={t('Profunditat b', 'Profundidad b', 'Bucket depth b')}
          value={depth}
          min={1.5}
          max={6}
          step={0.5}
          format={(v) => `${trim(v, 1)} kB`}
          onChange={setDepth}
        />
        <Segmented
          label={t(
            'Si falten fitxes',
            'Si faltan fichas',
            'When short of tokens',
          )}
          value={waits ? 'waits' : 'dropped'}
          options={[
            {
              value: 'dropped',
              label: t(
                'Descarta (policia)',
                'Descartar (policía)',
                'Discard (policer)',
              ),
            },
            {
              value: 'waits',
              label: t(
                'Encua (conformador)',
                'Encolar (conformador)',
                'Queue (shaper)',
              ),
            },
          ]}
          onChange={(v) => {
            setWaits(v === 'waits')
          }}
        />
      </Controls>
      <Readings
        items={[
          waits
            ? {
                label: t('Retard màxim', 'Retardo máximo', 'Max delay'),
                value: `${trim(delay)} ms`,
              }
            : {
                label: t('Acceptats', 'Aceptados', 'Accepted'),
                value: `${String(passed)} ${t('de', 'de', 'of')} 7`,
              },
          ...(waits
            ? [
                {
                  label: t('Última sortida', 'Última salida', 'Last departure'),
                  value: `${trim(lastOut)} ms`,
                },
              ]
            : []),
          {
            label: t('Ràfega màxima', 'Ráfaga máxima', 'Max burst'),
            value: plural(
              Math.floor(depth / 1.5 + 1e-9),
              t('paquet', 'paquete', 'packet'),
              t('paquets', 'paquetes', 'packets'),
            ),
          },
        ]}
      />
    </Figure>
  )
}

export function BurstFigure() {
  const { t } = useLocale()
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
    committed: {
      label: t('dins de Bc', 'dentro de Bc', 'inside Bc'),
      color: 'var(--ok)',
    },
    marked: {
      label: t(
        'marcada, dins de Be',
        'marcada, dentro de Be',
        'marked, inside Be',
      ),
      color: 'var(--tol)',
    },
    dropped: {
      label: t('descartada', 'descartada', 'dropped'),
      color: 'var(--bad)',
    },
  } as const
  const count = (k: keyof typeof names) =>
    classes.filter((c) => c.result === k).length
  const committedCount = count('committed')
  const markedCount = count('marked')
  const droppedCount = count('dropped')
  return (
    <Figure
      title={t(
        "Ràfega compromesa i d'excés",
        'Ráfaga comprometida y de exceso',
        'Committed and excess burst',
      )}
      note={t(
        "Línia d'accés de 10 Mbit/s, Tc = 6 ms, Be = 12 kbit.",
        'Línea de acceso de 10 Mbit/s, Tc = 6 ms, Be = 12 kbit.',
        '10 Mbit/s access line, Tc = 6 ms, Be = 12 kbit.',
      )}
    >
      <Canvas
        height={260}
        label={t(
          `${String(committedCount)} trames compromeses, ${String(markedCount)} marcades, ${String(droppedCount)} descartades.`,
          `${String(committedCount)} tramas comprometidas, ${String(markedCount)} marcadas, ${String(droppedCount)} descartadas.`,
          `${String(committedCount)} frames committed, ${String(markedCount)} marked, ${String(droppedCount)} dropped.`,
        )}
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
              {[0, 2, 4, 6].map((tick) => (
                <text
                  key={tick}
                  x={x(tick)}
                  y={234}
                  textAnchor={tick === 6 ? 'end' : 'middle'}
                  className="soft"
                >
                  {tick}
                </text>
              ))}
              <text x={w - 12} y={252} textAnchor="end" className="soft">
                {t('temps, ms', 'tiempo, ms', 'time, ms')}
              </text>
              <text x={44} y={252} className="soft">
                {t('kbit acceptats', 'kbit aceptados', 'kbit accepted')}
              </text>
            </>
          )
        }}
      </Canvas>
      <Legend items={Object.values(names)} />
      <Controls>
        <Slider
          label={t(
            'Velocitat compromesa CIR',
            'Velocidad comprometida CIR',
            'Committed rate CIR',
          )}
          value={cir}
          min={2}
          max={6}
          format={(v) => `${String(v)} Mbit/s`}
          onChange={setCir}
        />
        <Segmented
          label={t('Mida de trama', 'Tamaño de trama', 'Frame size')}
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
            label: t('Compromeses', 'Comprometidas', 'Committed'),
            value: plural(
              committedCount,
              t('trama', 'trama', 'frame'),
              t('trames', 'tramas', 'frames'),
            ),
            tone: 'ok',
          },
          {
            label: t('Marcades', 'Marcadas', 'Marked'),
            value: plural(
              markedCount,
              t('trama', 'trama', 'frame'),
              t('trames', 'tramas', 'frames'),
            ),
            tone: 'tol',
          },
          {
            label: t('Descartades', 'Descartadas', 'Dropped'),
            value: plural(
              droppedCount,
              t('trama', 'trama', 'frame'),
              t('trames', 'tramas', 'frames'),
            ),
            tone: 'bad',
          },
        ]}
      />
    </Figure>
  )
}
