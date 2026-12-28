import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { DRILLS } from '@/content/drills/index.ts'
import { unitsFor } from '@/content/units.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useTitle } from '@/lib/use-title.ts'
import { LessonToc } from './LessonToc.tsx'
import { LineMap } from './Shell.tsx'
import { T } from './Tex.tsx'

export interface LessonSubSection {
  readonly id: string
  readonly title: string
}

export interface LessonSection {
  readonly id: string
  readonly title: string
  readonly sub?: ReadonlyArray<LessonSubSection>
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
  const { locale, t } = useLocale()
  const units = unitsFor(locale)
  const index = units.findIndex((u) => u.path === path)
  const unit = units[index]
  if (unit === undefined) {
    throw new Error(`No unit at ${path}`)
  }
  const previous = units[index - 1]
  const next = units[index + 1]
  const drills = DRILLS.filter((d) => d.unit === path).map((d) => ({
    id: d.id,
    title: d.title[locale],
    asks: d.asks[locale],
    minutes: d.minutes,
  }))
  const overviewLabel = t('Resum', 'Resumen', 'Overview')
  const practiceLabel = t('Pràctica', 'Práctica', 'Practice')
  const tocItems = useMemo(
    () => [
      { id: 'overview', title: overviewLabel, depth: 1 as const },
      ...sections.flatMap((s) => [
        { id: s.id, title: s.title, depth: 1 as const },
        ...(s.sub ?? []).map((sub) => ({
          id: sub.id,
          title: sub.title,
          depth: 2 as const,
        })),
      ]),
      { id: 'practice', title: practiceLabel, depth: 1 as const },
    ],
    [overviewLabel, practiceLabel, sections],
  )
  useTitle(unit.title)
  return (
    <>
      <LineMap />
      <LessonToc items={tocItems} variant="mobile" />
      <div className="mx-auto grid max-w-[1180px] gap-x-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_14.5rem] xl:grid-cols-[minmax(0,1fr)_16rem]">
        <article className="min-w-0 pt-10 sm:pt-12">
          <header id="overview" className="scroll-mt-16 lg:scroll-mt-6">
            <h1 className="text-[2.6rem] sm:text-[3.6rem]">{unit.title}</h1>
            <p className="mt-4 max-w-[42rem] text-[1.3rem] leading-snug text-pretty">
              <T>{lead}</T>
            </p>
            <p className="mt-4 text-[1rem] text-soft">
              {unit.marks > 0
                ? t(
                    `${String(unit.marks)}% dels punts dels finals anteriors.`,
                    `${String(unit.marks)}% de los puntos de finales anteriores.`,
                    `${String(unit.marks)}% of past final marks.`,
                  )
                : t(
                    "Material de laboratori (no entra a l'examen final escrit).",
                    'Material de laboratorio (no entra en el examen final escrito).',
                    'Lab material (not tested on the written final).',
                  )}
            </p>
          </header>
          {sections.map((s) => (
            <section
              key={s.id}
              id={s.id}
              className="mt-14 scroll-mt-16 lg:scroll-mt-6"
            >
              <h2 className="text-[1.9rem] sm:text-[2.2rem]">{s.title}</h2>
              <div className="mt-4 space-y-5 [&>ol]:max-w-[42rem] [&>p]:max-w-[42rem] [&>ul]:max-w-[42rem]">
                {s.body}
              </div>
            </section>
          ))}
          <section id="practice" className="mt-14 scroll-mt-16 lg:scroll-mt-6">
            <h2 className="text-[1.9rem] sm:text-[2.2rem]">{practiceLabel}</h2>
            <DrillLinks drills={drills} />
          </section>
          <nav
            aria-label={t(
              'Lliçó anterior i següent',
              'Lección anterior y siguiente',
              'Previous and next lesson',
            )}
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
                {t('Simulacre', 'Simulacro', 'Mock final')} →
              </Link>
            ) : (
              <Link to={next.path} className="prose-link">
                {next.title} →
              </Link>
            )}
          </nav>
        </article>
        <aside className="hidden lg:block">
          <LessonToc items={tocItems} variant="desktop" />
        </aside>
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
