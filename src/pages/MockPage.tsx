import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PartView, Statement } from '@/components/PartView.tsx'
import { Button } from '@/components/controls.tsx'
import { BLANK, answered, gradeProblem } from '@/content/drills/grade.ts'
import type { Answer } from '@/content/drills/grade.ts'
import { buildPaper } from '@/content/mock.ts'
import type { Question } from '@/content/mock.ts'
import { unitsFor } from '@/content/units.ts'
import { fix, trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { LocalizedLink as Link } from '@/lib/locale.tsx'
import { clearPaper, loadPaper, savePaper } from '@/lib/paper-store.ts'
import type { PaperState } from '@/lib/paper-store.ts'
import { useTitle } from '@/lib/use-title.ts'

const MINUTES = 135

function formatMarks(value: number, locale: Locale): string {
  const unit =
    locale === 'ca'
      ? value === 1
        ? 'punt'
        : 'punts'
      : locale === 'es'
        ? value === 1
          ? 'punto'
          : 'puntos'
        : value === 1
          ? 'mark'
          : 'marks'
  return `${trim(value)} ${unit}`
}

function Clock({
  startedAt,
  finishedAt,
}: {
  readonly startedAt: number
  readonly finishedAt: number | undefined
}) {
  const { t } = useLocale()
  const [now, setNow] = useState(() => finishedAt ?? Date.now())
  useEffect(() => {
    if (finishedAt !== undefined) {
      return undefined
    }
    const timer = setInterval(() => {
      setNow(Date.now())
    }, 1000)
    return () => {
      clearInterval(timer)
    }
  }, [finishedAt])
  const used = Math.floor(((finishedAt ?? now) - startedAt) / 60000)
  const left = MINUTES - used
  return (
    <span className="num font-semibold">
      {finishedAt !== undefined
        ? t(
            `Acabat en ${String(used)} min`,
            `Terminado en ${String(used)} min`,
            `Finished in ${String(used)} min`,
          )
        : used < MINUTES
          ? t(
              `${left === 1 ? 'Queda' : 'Queden'} ${String(left)} min`,
              `${left === 1 ? 'Queda' : 'Quedan'} ${String(left)} min`,
              `${String(left)} min left`,
            )
          : t(
              `${String(used - MINUTES)} min fora de temps`,
              `${String(used - MINUTES)} min fuera de tiempo`,
              `${String(used - MINUTES)} min over time`,
            )}
    </span>
  )
}

function Result({
  paper,
  answers,
}: {
  readonly paper: ReadonlyArray<Question>
  readonly answers: PaperState['answers']
}) {
  const { locale, t } = useLocale()
  const units = unitsFor(locale)
  const scores = paper.map(
    (q, i) => q.marks * gradeProblem(q.problem, answers[i] ?? []),
  )
  const total = scores.reduce((a, b) => a + b, 0)
  const pending = paper.some((q, i) =>
    q.problem.parts.some(
      (p, k) =>
        p.check.kind === 'open' &&
        answered(p, answers[i]?.[k] ?? BLANK) &&
        (answers[i]?.[k]?.picks.length ?? 0) === 0,
    ),
  )
  const worst = paper
    .map((q, i) => ({ q, lost: q.marks - (scores[i] ?? 0) }))
    .filter((x) => x.lost > 0.005)
    .sort((a, b) => b.lost - a.lost)
    .slice(0, 3)
  return (
    <section
      aria-live="polite"
      className="mt-8 rounded-lg bg-panel px-4 py-5 sm:px-6"
    >
      <p className="font-sign text-[3.4rem] leading-none font-bold">
        {fix(total)}{' '}
        <span className="text-[1.6rem]">
          {t('sobre 10', 'sobre 10', 'out of 10')}
        </span>
      </p>
      {pending ? (
        <p className="mt-2">
          {t(
            'Puntua les respostes obertes marcant els punts que has cobert.',
            'Puntúa las respuestas abiertas marcando los puntos que has cubierto.',
            'Score written answers by ticking the points you covered.',
          )}
        </p>
      ) : null}
      {worst.length === 0 ? null : (
        <>
          <h2 className="mt-5 text-[1.35rem]">
            {t('Punts perduts', 'Puntos perdidos', 'Marks lost')}
          </h2>
          <ul className="mt-2 space-y-1.5">
            {worst.map(({ q, lost }) => (
              <li key={q.id}>
                <span className="num font-semibold">−{trim(lost)}</span>{' '}
                {q.title}.{' '}
                <Link to={q.unit} className="prose-link">
                  {units.find((u) => u.path === q.unit)?.title}
                </Link>
                {t(' o ', ' o ', ' or ')}
                <Link to={`/drills/${q.id}`} className="prose-link">
                  {t(
                    'torna-ho a practicar',
                    'practicarlo de nuevo',
                    'practise it again',
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function Paper({ seed }: { readonly seed: number }) {
  const { locale, t } = useLocale()
  const units = unitsFor(locale)
  const paper = useMemo(() => buildPaper(seed, locale), [seed, locale])
  const [state, setState] = useState(() => loadPaper(seed))
  const update = (next: PaperState) => {
    setState(next)
    savePaper(seed, next)
  }
  if (state === undefined) {
    return (
      <>
        <p className="mt-4 max-w-[42rem] text-[1.3rem] leading-snug text-pretty">
          {t(
            `Deu exercicis, deu punts, ${String(Math.floor(MINUTES / 60))} h ${String(MINUTES % 60)} min, ponderats com els finals anteriors.`,
            `Diez ejercicios, diez puntos, ${String(Math.floor(MINUTES / 60))} h ${String(MINUTES % 60)} min, ponderados como los finales anteriores.`,
            `Ten questions, ten marks, ${String(Math.floor(MINUTES / 60))} h ${String(MINUTES % 60)} min, weighted like past finals.`,
          )}
        </p>
        <ol className="mt-8 border-t border-line">
          {paper.map((q, i) => (
            <li
              key={q.id}
              className="flex items-baseline gap-4 border-b border-line py-2.5"
            >
              <span className="num w-6 text-soft">{i + 1}</span>
              <span className="flex-1">
                {units.find((u) => u.path === q.unit)?.title}
              </span>
              <span className="num text-soft">
                {formatMarks(q.marks, locale)}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <Button
            primary
            onClick={() => {
              update({
                startedAt: Date.now(),
                finishedAt: undefined,
                answers: paper.map((q) => q.problem.parts.map(() => BLANK)),
              })
            }}
          >
            {t(
              `Comença l'examen ${String(seed)}`,
              `Empezar el examen ${String(seed)}`,
              `Start paper ${String(seed)}`,
            )}
          </Button>
        </div>
      </>
    )
  }
  const done = state.finishedAt !== undefined
  const setAnswer = (q: number, p: number, answer: Answer) => {
    update({
      ...state,
      answers: paper.map((question, i) =>
        question.problem.parts.map((_, k) =>
          i === q && k === p ? answer : (state.answers[i]?.[k] ?? BLANK),
        ),
      ),
    })
  }
  const parts = paper.flatMap((q, i) =>
    q.problem.parts.map((p, k) => ({ p, a: state.answers[i]?.[k] ?? BLANK })),
  )
  const filled = parts.filter(({ p, a }) => answered(p, a)).length
  return (
    <>
      <div className="sticky top-0 z-10 -mx-4 mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line bg-bg px-4 py-3 sm:-mx-6 sm:px-6">
        <Clock startedAt={state.startedAt} finishedAt={state.finishedAt} />
        <span className="num text-soft">
          {t(
            `${String(filled)} de ${String(parts.length)} apartats respostos`,
            `${String(filled)} de ${String(parts.length)} apartados respondidos`,
            `${String(filled)} of ${String(parts.length)} parts answered`,
          )}
        </span>
      </div>
      {done ? <Result paper={paper} answers={state.answers} /> : null}
      {paper.map((q, i) => (
        <section key={q.id} className="mt-14">
          <h2 className="flex flex-wrap items-baseline justify-between gap-x-6 text-[1.7rem]">
            <span>
              {i + 1}. {q.title}
            </span>
            <span className="num font-sans text-[1.05rem] font-medium text-soft">
              {done
                ? `${trim(q.marks * gradeProblem(q.problem, state.answers[i] ?? []))} ${t('de', 'de', 'of')} ${formatMarks(q.marks, locale)}`
                : formatMarks(q.marks, locale)}
            </span>
          </h2>
          <div className="mt-4">
            <Statement problem={q.problem} />
          </div>
          <ol className="mt-6 space-y-6">
            {q.problem.parts.map((part, k) => (
              <PartView
                key={k}
                part={part}
                index={k}
                answer={state.answers[i]?.[k] ?? BLANK}
                revealed={done}
                onAnswer={(a) => {
                  setAnswer(i, k, a)
                }}
              />
            ))}
          </ol>
        </section>
      ))}
      <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-line pt-6">
        {done ? (
          <Button
            primary
            onClick={() => {
              window.scrollTo(0, 0)
            }}
          >
            {t('Torna a la nota', 'Volver a la nota', 'Back to score')}
          </Button>
        ) : (
          <Button
            primary
            onClick={() => {
              update({ ...state, finishedAt: Date.now() })
              window.scrollTo(0, 0)
            }}
          >
            {t('Lliura', 'Entregar', 'Hand it in')}
          </Button>
        )}
        {done ? (
          <Button
            onClick={() => {
              clearPaper(seed)
              setState(undefined)
              window.scrollTo(0, 0)
            }}
          >
            {t(
              `Repeteix l'examen ${String(seed)}`,
              `Repetir el examen ${String(seed)}`,
              `Repeat paper ${String(seed)}`,
            )}
          </Button>
        ) : null}
      </div>
    </>
  )
}

export function MockPage() {
  const { t } = useLocale()
  const title = t('Simulacre', 'Simulacro', 'Mock final')
  useTitle(title)
  const [params, setParams] = useSearchParams()
  const given = Number(params.get('paper') ?? '1')
  const seed = Number.isSafeInteger(given) && given > 0 ? given : 1
  return (
    <div className="mx-auto max-w-[860px] px-4 pt-10 sm:px-6 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2.6rem] sm:text-[3.6rem]">{title}</h1>
        <Button
          onClick={() => {
            setParams((prev) => {
              const nextParams = new URLSearchParams(prev)
              nextParams.set('paper', String(seed + 1))
              return nextParams
            })
            window.scrollTo(0, 0)
          }}
        >
          {t(
            `Ves a l'examen ${String(seed + 1)}`,
            `Ir al examen ${String(seed + 1)}`,
            `Go to paper ${String(seed + 1)}`,
          )}
        </Button>
      </div>
      <Paper key={seed} seed={seed} />
    </div>
  )
}
