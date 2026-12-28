import { useState } from 'react'
import { useLocale } from '@/lib/locale-context.ts'
import { Eq, T } from './Tex.tsx'
import { Button } from './controls.tsx'

/** Commit to an answer before the explanation appears. */
export function Predict({
  question,
  options,
  answer,
  why,
}: {
  readonly question: string
  readonly options: ReadonlyArray<string>
  readonly answer: number
  readonly why: string
}) {
  const { t } = useLocale()
  const [choice, setChoice] = useState<number>()
  return (
    <section className="rounded-lg border border-line px-4 py-5 sm:px-6">
      <h3 className="font-sans text-[1.125rem] leading-snug font-semibold">
        <T>{question}</T>
      </h3>
      <div className="mt-3 flex flex-col items-start gap-2">
        {options.map((option, i) => {
          const picked = choice === i
          const state =
            choice === undefined
              ? ''
              : i === answer
                ? 'border-ok'
                : picked
                  ? 'border-bad'
                  : 'opacity-60'
          return (
            <button
              key={option}
              type="button"
              aria-pressed={picked}
              onClick={() => {
                setChoice(i)
              }}
              className={`min-h-11 w-full rounded-md border border-edge bg-raised px-4 py-2 text-left leading-snug hover:border-ink ${state}`}
            >
              <T>{option}</T>
              {choice === undefined || (i !== answer && !picked) ? null : (
                <span
                  className={`ml-2 font-semibold ${i === answer ? 'text-ok' : 'text-bad'}`}
                >
                  {i === answer
                    ? t('Correcte', 'Correcto', 'Correct')
                    : t('Incorrecte', 'Incorrecto', 'Incorrect')}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <div aria-live="polite">
        {choice === undefined ? null : (
          <p className="mt-4 text-pretty">
            <T>{why}</T>
          </p>
        )}
      </div>
    </section>
  )
}

export interface WorkedStep {
  readonly do: string
  readonly eq?: string
}

/** A solution that opens one line at a time. */
export function Worked({
  id,
  title,
  problem,
  steps,
}: {
  readonly id?: string
  readonly title: string
  readonly problem: string
  readonly steps: ReadonlyArray<WorkedStep>
}) {
  const { t } = useLocale()
  const [shown, setShown] = useState(0)
  return (
    <section
      id={id}
      className="scroll-mt-16 rounded-lg border border-line px-4 py-5 sm:px-6 lg:scroll-mt-6"
    >
      <h3 className="text-[1.35rem] font-semibold">{title}</h3>
      <p className="mt-2 text-pretty">
        <T>{problem}</T>
      </p>
      <ol className="mt-4 space-y-4" aria-live="polite">
        {steps.slice(0, shown).map((s, i) => (
          <li key={s.do} className="flex gap-3">
            <span className="num mt-0.5 grid size-6 shrink-0 place-items-center rounded bg-ink text-[0.85rem] font-semibold text-bg">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-pretty">
                <T>{s.do}</T>
              </p>
              {s.eq === undefined ? null : <Eq>{s.eq}</Eq>}
            </div>
          </li>
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
        {shown < steps.length ? (
          <>
            <Button
              primary
              onClick={() => {
                setShown(shown + 1)
              }}
            >
              {shown === 0
                ? t('Primer pas', 'Primer paso', 'First step')
                : t('Pas següent', 'Siguiente paso', 'Next step')}
            </Button>
            <Button
              onClick={() => {
                setShown(steps.length)
              }}
            >
              {t("Mostra'ls tots", 'Mostrar todos', 'Show all')}
            </Button>
          </>
        ) : (
          <Button
            onClick={() => {
              setShown(0)
            }}
          >
            {t('Amaga els passos', 'Ocultar pasos', 'Hide steps')}
          </Button>
        )}
      </div>
    </section>
  )
}

/** Facts with no derivation behind them. */
export function ByHeart({ items }: { readonly items: ReadonlyArray<string> }) {
  const { t } = useLocale()
  return (
    <section className="rounded-lg border border-line px-4 py-5 sm:px-6">
      <h3 className="text-[1.35rem] font-semibold">
        {t('Per saber de memòria', 'Para saber de memoria', 'Learn by heart')}
      </h3>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 marker:text-edge">
        {items.map((item) => (
          <li key={item}>
            <T>{item}</T>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Table({
  caption,
  hideCaption = false,
  head,
  rows,
}: {
  readonly caption: string
  readonly hideCaption?: boolean
  readonly head: ReadonlyArray<string>
  readonly rows: ReadonlyArray<ReadonlyArray<string>>
}) {
  return (
    <div className="scroll-x" role="region" aria-label={caption} tabIndex={0}>
      <table className="num w-full border-collapse text-[1rem] leading-snug">
        <caption
          className={hideCaption ? 'sr-only' : 'pb-2 text-left font-semibold'}
        >
          {caption}
        </caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="border-b-2 border-ink py-2 pr-5 text-left align-bottom font-semibold"
              >
                <T>{h}</T>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join('|')}>
              {row.map((cell, i) => (
                <td
                  key={`${String(i)}${cell}`}
                  className="border-b border-line py-2 pr-5 align-top"
                >
                  <T>{cell}</T>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
