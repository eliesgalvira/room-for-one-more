import type { ReactNode } from 'react'
import { T } from './Tex.tsx'

export function Figure({
  title,
  children,
  note,
}: {
  readonly title: string
  readonly children: ReactNode
  readonly note?: string
}) {
  return (
    <figure className="my-7 rounded-lg bg-panel px-4 py-5 sm:px-6 sm:py-6">
      <figcaption className="mb-4 font-sign text-[1.35rem] leading-tight font-semibold">
        {title}
      </figcaption>
      <div className="space-y-5">{children}</div>
      {note === undefined ? null : (
        <p className="mt-4 max-w-[68ch] text-[0.98rem] text-soft">
          <T>{note}</T>
        </p>
      )}
    </figure>
  )
}

export interface Reading {
  readonly label: string
  readonly value: string
  readonly tone?: 'ok' | 'tol' | 'bad' | undefined
}

const DOT = { ok: 'bg-ok', tol: 'bg-tol', bad: 'bg-bad' } as const

export function Readings({
  items,
}: {
  readonly items: ReadonlyArray<Reading>
}) {
  return (
    <dl
      aria-live="polite"
      className="grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-[repeat(auto-fit,minmax(9.5rem,1fr))]"
    >
      {items.map((r) => (
        <div key={r.label} className="min-w-0">
          <dt className="text-[0.92rem] leading-snug text-soft">{r.label}</dt>
          <dd className="mt-0.5 flex items-center gap-2 text-[1.3rem] leading-tight font-semibold">
            {r.tone === undefined ? null : (
              <span
                aria-hidden
                className={`size-3 shrink-0 rounded-sm ${DOT[r.tone]}`}
              />
            )}
            <span className="min-w-0">{r.value}</span>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function Legend({
  items,
}: {
  readonly items: ReadonlyArray<{
    readonly label: string
    readonly color: string
    /** Drawn as an outline in the figure, not as a fill. */
    readonly outline?: 'solid' | 'dashed'
  }>
}) {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <span
            aria-hidden
            className="size-3.5 shrink-0 rounded-[3px]"
            style={
              i.outline === undefined
                ? { background: i.color }
                : { border: `2px ${i.outline} ${i.color}` }
            }
          />
          {i.label}
        </li>
      ))}
    </ul>
  )
}
