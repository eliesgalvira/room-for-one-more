import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { DRILLS } from '@/content/drills/index.ts'
import { UNITS } from '@/content/units.ts'
import { useTitle } from '@/lib/use-title.ts'
import { LineMap } from './Shell.tsx'
import { T } from './Tex.tsx'

export interface LessonSection {
  readonly id: string
  readonly title: string
  readonly body: ReactNode
}

export function Lesson({
  path,
  lead,
  sections,
}: {
  readonly path: string
  readonly lead: string
  readonly sections: ReadonlyArray<LessonSection>
}) {
  const index = UNITS.findIndex((u) => u.path === path)
  const unit = UNITS[index]
  if (unit === undefined) {
    throw new Error(`No unit at ${path}`)
  }
  const previous = UNITS[index - 1]
  const next = UNITS[index + 1]
  const drills = DRILLS.filter((d) => d.unit === path)
  useTitle(unit.title)
  return (
    <>
      <LineMap />
      <div className="mx-auto grid max-w-[1180px] gap-x-12 px-4 sm:px-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav aria-label="On this page" className="sticky top-6 pt-14">
            <ul className="space-y-2.5 text-[1rem] leading-snug">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-soft hover:text-ink">
                    {s.title}
                  </a>
                </li>
              ))}
              <li>
                <a href="#practice" className="text-soft hover:text-ink">
                  Practice
                </a>
              </li>
            </ul>
          </nav>
        </aside>
        <article className="min-w-0 pt-10 sm:pt-12">
          <h1 className="text-[2.6rem] sm:text-[3.6rem]">{unit.title}</h1>
          <p className="mt-4 max-w-[42rem] text-[1.3rem] leading-snug text-pretty">
            <T>{lead}</T>
          </p>
          <p className="mt-4 text-[1rem] text-soft">
            {unit.marks > 0
              ? `Worth ${String(unit.marks)} of every 100 marks in ten past finals.`
              : 'Needed for the labs. Ten past finals gave it no marks of its own.'}
          </p>
          {sections.map((s) => (
            <section key={s.id} id={s.id} className="mt-14">
              <h2 className="text-[1.9rem] sm:text-[2.2rem]">{s.title}</h2>
              <div className="mt-4 space-y-5 [&>ol]:max-w-[42rem] [&>p]:max-w-[42rem] [&>ul]:max-w-[42rem]">
                {s.body}
              </div>
            </section>
          ))}
          <section id="practice" className="mt-14">
            <h2 className="text-[1.9rem] sm:text-[2.2rem]">Practice</h2>
            <DrillLinks drills={drills} />
          </section>
          <nav
            aria-label="Previous and next lesson"
            className="mt-14 flex flex-wrap justify-between gap-4 border-t border-line pt-6 text-[1.05rem]"
          >
            {previous === undefined ? (
              <span />
            ) : (
              <Link to={previous.path} className="prose-link">
                ← {previous.title}
              </Link>
            )}
            {next === undefined ? (
              <Link to="/mock" className="prose-link">
                Mock final →
              </Link>
            ) : (
              <Link to={next.path} className="prose-link">
                {next.title} →
              </Link>
            )}
          </nav>
        </article>
      </div>
    </>
  )
}

export function DrillLinks({
  drills,
}: {
  readonly drills: ReadonlyArray<{
    readonly id: string
    readonly title: string
    readonly asks: string
    readonly minutes: number
  }>
}) {
  return (
    <ul className="mt-4 border-t border-line">
      {drills.map((d) => (
        <li key={d.id} className="border-b border-line">
          <Link
            to={`/drills/${d.id}`}
            className="group flex items-baseline gap-x-6 py-3.5"
          >
            <span className="min-w-0 flex-1">
              <span className="font-semibold group-hover:underline">
                {d.title}
              </span>
              <span className="block text-[1rem] text-soft">{d.asks}</span>
            </span>
            <span className="num text-[1rem] whitespace-nowrap text-soft">
              {d.minutes} min
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
