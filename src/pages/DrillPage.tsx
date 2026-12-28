import { useMemo, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { PartView, Statement } from '@/components/PartView.tsx'
import { Button } from '@/components/controls.tsx'
import { BLANK, answered, grade } from '@/content/drills/grade.ts'
import type { Answer } from '@/content/drills/grade.ts'
import { DRILLS, drillById } from '@/content/drills/index.ts'
import type { Drill } from '@/content/drills/types.ts'
import { unitsFor } from '@/content/units.ts'
import { createRng } from '@/domain/rng.ts'
import { trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { useTitle } from '@/lib/use-title.ts'
import { NotFoundPage } from './NotFoundPage.tsx'

function Session({
  drill,
  seed,
}: {
  readonly drill: Drill
  readonly seed: number
}) {
  const { locale, t } = useLocale()
  const problem = useMemo(
    () => drill.make(createRng(seed), locale),
    [drill, seed, locale],
  )
  const [answers, setAnswers] = useState<ReadonlyArray<Answer>>(() =>
    problem.parts.map(() => BLANK),
  )
  const [open, setOpen] = useState<ReadonlyArray<number>>([])
  const total = problem.parts.reduce(
    (s, p, i) => s + (open.includes(i) ? grade(p, answers[i] ?? BLANK) : 0),
    0,
  )
  return (
    <>
      <div className="mt-6">
        <Statement problem={problem} />
      </div>
      <ol className="mt-8 space-y-7">
        {problem.parts.map((part, i) => {
          const answer = answers[i] ?? BLANK
          const hasAnswer = answered(part, answer)
          const buttonText = hasAnswer
            ? t('Comprova', 'Comprobar', 'Check')
            : t('Mostra la solució', 'Ver solución', 'Show solution')
          return (
            <PartView
              key={i}
              part={part}
              index={i}
              answer={answer}
              revealed={open.includes(i)}
              onAnswer={(a) => {
                setAnswers(answers.map((o, k) => (k === i ? a : o)))
              }}
            >
              {open.includes(i) ? null : (
                <Button
                  primary={hasAnswer}
                  label={`${buttonText}, ${t('apartat', 'apartado', 'part')} ${'abcdefgh'[i] ?? ''}`}
                  onClick={() => {
                    setOpen([...open, i])
                  }}
                >
                  {buttonText}
                </Button>
              )}
            </PartView>
          )
        })}
      </ol>
      {open.length === problem.parts.length ? (
        <p className="mt-8 text-[1.3rem] font-semibold">
          {t(
            `${trim(total)} de ${String(problem.parts.length)} apartats correctes.`,
            `${trim(total)} de ${String(problem.parts.length)} apartados correctos.`,
            `${trim(total)} of ${String(problem.parts.length)} parts correct.`,
          )}
        </p>
      ) : null}
    </>
  )
}

export function DrillPage() {
  const { locale, t } = useLocale()
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const drill = drillById(id)
  useTitle(drill?.title[locale] ?? t('Problema', 'Problema', 'Drill'))
  if (drill === undefined) {
    return <NotFoundPage />
  }
  const given = Number(params.get('seed') ?? '1')
  const seed = Number.isSafeInteger(given) && given > 0 ? given : 1
  const unit = unitsFor(locale).find((u) => u.path === drill.unit)
  const same = DRILLS.filter((d) => d.unit === drill.unit)
  const next = same[same.indexOf(drill) + 1]
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-10 sm:px-6 sm:pt-12">
      <p className="text-[1rem]">
        <Link to="/drills" className="prose-link">
          {t('Problemes', 'Problemas', 'Drills')}
        </Link>
        {unit === undefined ? null : (
          <>
            {' / '}
            <Link to={unit.path} className="prose-link">
              {unit.title}
            </Link>
          </>
        )}
      </p>
      <h1 className="mt-3 text-[2.4rem] sm:text-[3.2rem]">
        {drill.title[locale]}
      </h1>
      <Session key={`${drill.id}-${String(seed)}`} drill={drill} seed={seed} />
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line pt-6">
        <Button
          primary
          onClick={() => {
            setParams((prev) => {
              const nextParams = new URLSearchParams(prev)
              nextParams.set('seed', String(seed + 1))
              return nextParams
            })
            window.scrollTo(0, 0)
          }}
        >
          {t(
            'Mateix problema, altres dades',
            'Mismo problema, otros datos',
            'Same problem, new numbers',
          )}
        </Button>
        {next === undefined ? null : (
          <Link to={`/drills/${next.id}`} className="prose-link">
            {next.title[locale]} →
          </Link>
        )}
      </div>
    </div>
  )
}
