import { useId } from 'react'
import type { ReactNode } from 'react'
import { answered, grade } from '@/content/drills/grade.ts'
import type { Answer } from '@/content/drills/grade.ts'
import type { Part, Problem } from '@/content/drills/types.ts'
import { trim } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { Eq, T } from './Tex.tsx'
import { Table } from './blocks.tsx'

const LETTERS = 'abcdefgh'

const SINGULAR_UNIT: Readonly<Record<string, string>> = {
  trames: 'trama',
  sortides: 'sortida',
  fibres: 'fibra',
  càmeres: 'càmera',
  hogares: 'hogar',
  llars: 'llar',
  paquets: 'paquet',
  fragments: 'fragment',
  ports: 'port',
  segments: 'segment',
  paquetes: 'paquete',
  tramas: 'trama',
  salidas: 'salida',
  fibras: 'fibra',
  cámaras: 'cámara',
  segmentos: 'segmento',
  fragmentos: 'fragmento',
  puertos: 'puerto',
  frames: 'frame',
  packets: 'packet',
  homes: 'home',
  outputs: 'output',
  cameras: 'camera',
  bytes: 'byte',
  bits: 'bit',
  hosts: 'host',
}

function singularUnit(unit: string): string {
  return SINGULAR_UNIT[unit] ?? unit.replace(/^(\w{3,})s$/, '$1')
}

export function Statement({ problem }: { readonly problem: Problem }) {
  return (
    <div className="max-w-[44rem] space-y-3">
      {problem.statement.map((s) => (
        <p key={s} className="text-pretty">
          <T>{s}</T>
        </p>
      ))}
      {problem.table === undefined ? null : (
        <div className="max-w-[34rem] pt-1">
          <Table {...problem.table} />
        </div>
      )}
    </div>
  )
}

function correctText(part: Part, locale: Locale): string {
  const { check } = part
  switch (check.kind) {
    case 'number':
      return `${trim(check.answer, Math.abs(check.answer) < 1 ? 4 : 2)} ${
        check.answer === 1 ? singularUnit(check.unit) : check.unit
      }`.trim()
    case 'choice':
      return check.options[check.correct] ?? ''
    case 'multi':
      return check.correct.length === 0
        ? locale === 'ca'
          ? 'cap'
          : locale === 'es'
            ? 'ninguno'
            : 'none'
        : check.correct.map((c) => check.options[c] ?? '').join(', ')
    case 'text':
      return check.answer
    case 'open':
      return ''
  }
}

export function PartView({
  part,
  index,
  answer,
  onAnswer,
  revealed,
  children,
}: {
  readonly part: Part
  readonly index: number
  readonly answer: Answer
  readonly onAnswer: (answer: Answer) => void
  readonly revealed: boolean
  readonly children?: ReactNode
}) {
  const { locale, t } = useLocale()
  const id = useId()
  const unitId = useId()
  const { check } = part
  const score = grade(part, answer)
  const single = check.kind === 'choice'
  const toggle = (i: number) => {
    onAnswer({
      ...answer,
      picks: single
        ? [i]
        : answer.picks.includes(i)
          ? answer.picks.filter((p) => p !== i)
          : [...answer.picks, i],
    })
  }
  return (
    <li className="border-t border-line pt-5">
      <div className="flex gap-3">
        <span aria-hidden className="font-semibold">
          {LETTERS[index]})
        </span>
        <div className="min-w-0 flex-1 space-y-3">
          <p id={id} className="max-w-[42rem] font-medium text-pretty">
            <span className="sr-only">
              {t('Apartat', 'Apartado', 'Part')} {LETTERS[index]}:{' '}
            </span>
            <T>{part.ask}</T>
          </p>
          {check.kind === 'number' || check.kind === 'text' ? (
            <div className="flex items-center gap-2.5">
              <input
                aria-labelledby={`${id} ${unitId}`}
                inputMode={check.kind === 'number' ? 'decimal' : 'text'}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                readOnly={revealed}
                value={answer.text}
                placeholder={check.kind === 'text' ? check.hint : undefined}
                onChange={(e) => {
                  onAnswer({ ...answer, text: e.target.value })
                }}
                className={`num min-h-11 w-full rounded-md border border-edge bg-raised px-3 placeholder:text-soft read-only:bg-panel ${check.kind === 'number' ? 'max-w-40' : 'max-w-sm'}`}
              />
              {check.kind === 'number' ? (
                <span id={unitId} className="text-soft">
                  {check.unit}
                </span>
              ) : null}
            </div>
          ) : check.kind === 'open' ? (
            <textarea
              aria-labelledby={id}
              rows={4}
              readOnly={revealed}
              value={answer.text}
              onChange={(e) => {
                onAnswer({ ...answer, text: e.target.value })
              }}
              className="w-full max-w-[42rem] rounded-md border border-edge bg-raised px-3 py-2 read-only:bg-panel"
            />
          ) : (
            <div
              role="group"
              aria-labelledby={id}
              className={
                single
                  ? 'flex max-w-[42rem] flex-col gap-1.5'
                  : 'flex flex-wrap gap-1.5'
              }
            >
              {check.options.map((o, i) => (
                <button
                  key={o}
                  type="button"
                  aria-pressed={answer.picks.includes(i)}
                  disabled={revealed}
                  onClick={() => {
                    toggle(i)
                  }}
                  className="num min-h-11 rounded-md border border-edge bg-raised px-3.5 py-2 text-left leading-snug enabled:hover:border-ink disabled:cursor-default aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
                >
                  <T>{o}</T>
                </button>
              ))}
            </div>
          )}
          {revealed ? (
            <div className="space-y-3" aria-live="polite">
              {check.kind === 'open' ? (
                <fieldset className="max-w-[42rem] rounded-lg bg-panel px-4 py-3">
                  <legend className="sr-only">
                    {t(
                      "Punts d'una resposta completa",
                      'Puntos de una respuesta completa',
                      'Points in a full answer',
                    )}
                  </legend>
                  <p className="font-semibold">
                    {answered(part, answer)
                      ? t(
                          'Marca els punts que ha cobert la teva resposta',
                          'Marca los puntos que ha cubierto tu respuesta',
                          'Tick the points your answer covered',
                        )
                      : t(
                          'Sense resposta. Punts esperats',
                          'Sin respuesta. Puntos esperados',
                          'No answer. Expected points',
                        )}
                  </p>
                  {check.points.map((point, i) => (
                    <label
                      key={point}
                      className="mt-2 flex items-start gap-3 has-enabled:cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={!answered(part, answer)}
                        checked={answer.picks.includes(i)}
                        onChange={() => {
                          toggle(i)
                        }}
                        className="mt-1 size-5 shrink-0 accent-[var(--ok)]"
                      />
                      <span>
                        <T>{point}</T>
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <>
                  <p>
                    <span
                      className={`mr-2 font-semibold ${score === 1 ? 'text-ok' : 'text-bad'}`}
                    >
                      {score === 1
                        ? t('Correcte.', 'Correcto.', 'Correct.')
                        : score > 0
                          ? t(
                              'Parcialment correcte.',
                              'Parcialmente correcto.',
                              'Partially correct.',
                            )
                          : answered(part, answer)
                            ? t('Incorrecte.', 'Incorrecto.', 'Incorrect.')
                            : t(
                                'Sense resposta.',
                                'Sin respuesta.',
                                'Unanswered.',
                              )}
                    </span>
                    <strong className="num font-semibold">
                      {correctText(part, locale)}
                    </strong>
                  </p>
                  <ol className="max-w-[46rem] space-y-2 rounded-lg bg-panel px-4 py-3">
                    {part.solution.map((s, i) => (
                      <li key={i} className="min-w-0">
                        <p>
                          <T>{s.do}</T>
                        </p>
                        {s.eq === undefined ? null : <Eq>{s.eq}</Eq>}
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </li>
  )
}
