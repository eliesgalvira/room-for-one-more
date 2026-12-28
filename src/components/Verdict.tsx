import type { Verdict } from '@/domain/policing.ts'
import { useLocale } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'

const NAMES: Readonly<Record<Locale, Readonly<Record<Verdict, string>>>> = {
  ca: {
    regular: 'Regular',
    tolerated: 'Tolerat',
    discarded: 'Descartat',
  },
  es: {
    regular: 'Regular',
    tolerated: 'Tolerado',
    discarded: 'Descartado',
  },
  en: {
    regular: 'Regular',
    tolerated: 'Tolerated',
    discarded: 'Discarded',
  },
}

const FILL: Readonly<Record<Verdict, string>> = {
  regular: 'var(--ok)',
  tolerated: 'var(--tol)',
  discarded: 'var(--bad)',
}

/** Shape as well as colour: square, diamond, cross. */
export function VerdictMark({
  verdict,
  x,
  y,
}: {
  readonly verdict: Verdict
  readonly x: number
  readonly y: number
}) {
  const move = `translate(${String(x)} ${String(y)})`
  return verdict === 'discarded' ? (
    <path
      d="M-5-5 5 5M5-5-5 5"
      transform={move}
      stroke={FILL.discarded}
      strokeWidth="3"
      strokeLinecap="round"
    />
  ) : (
    <rect
      x="-6"
      y="-6"
      width="12"
      height="12"
      rx="2"
      transform={
        verdict === 'tolerated' ? `${move} rotate(45) scale(.9)` : move
      }
      fill={FILL[verdict]}
    />
  )
}

/** Mark and name inside an SVG, with `x` at the centre of the mark. */
export function VerdictTag({
  verdict,
  x,
  y,
}: {
  readonly verdict: Verdict
  readonly x: number
  readonly y: number
}) {
  const { locale } = useLocale()
  return (
    <>
      <VerdictMark verdict={verdict} x={x} y={y - 5} />
      <text x={x + 14} y={y} className="strong">
        {NAMES[locale][verdict]}
      </text>
    </>
  )
}

export function VerdictLabel({
  verdict,
  name,
}: {
  readonly verdict: Verdict
  readonly name?: string
}) {
  const { locale } = useLocale()
  return (
    <span className="inline-flex items-center gap-2">
      <svg viewBox="-9 -9 18 18" className="size-4 shrink-0" aria-hidden>
        <VerdictMark verdict={verdict} x={0} y={0} />
      </svg>
      {name ?? NAMES[locale][verdict]}
    </span>
  )
}

export function VerdictLegend() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
      {(['regular', 'tolerated', 'discarded'] as const).map((v) => (
        <li key={v}>
          <VerdictLabel verdict={v} />
        </li>
      ))}
    </ul>
  )
}
