import { useId, useState } from 'react'
import { useLocale } from '@/lib/locale-context.ts'
import { parseNumber } from '@/lib/parse.ts'

const BOX =
  'min-h-10 w-full rounded-md border border-edge bg-raised px-3 py-1 aria-invalid:border-bad'

/** A number the reader can type, with a unit beside it. */
export function NumberField({
  label,
  value,
  unit,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  onChange,
}: {
  readonly label: string
  readonly value: number
  readonly unit: string
  readonly min?: number
  readonly max?: number
  readonly onChange: (value: number) => void
}) {
  const id = useId()
  const [text, setText] = useState(String(value))
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    if (parseNumber(text) !== value) {
      setText(String(value))
    }
  }
  const parsed = parseNumber(text)
  const valid = parsed !== undefined && parsed >= min && parsed <= max
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.95rem]">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          inputMode="decimal"
          value={text}
          aria-invalid={!valid}
          className={`num ${BOX} max-w-32`}
          onChange={(e) => {
            setText(e.target.value)
            const n = parseNumber(e.target.value)
            if (n !== undefined && n >= min && n <= max) {
              onChange(n)
            }
          }}
        />
        <span className="text-[0.95rem] whitespace-nowrap text-soft">
          {unit}
        </span>
      </div>
    </div>
  )
}

/** An increasing list of times, typed the way a problem states it. */
export function TimesField({
  label,
  value,
  unit,
  onChange,
}: {
  readonly label: string
  readonly value: ReadonlyArray<number>
  readonly unit: string
  readonly onChange: (value: Array<number>) => void
}) {
  const { t } = useLocale()
  const id = useId()
  const [text, setText] = useState(value.join(' '))
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    if (parseTimes(text)?.join() !== value.join()) {
      setText(value.join(' '))
    }
  }
  const valid = parseTimes(text) !== undefined
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.95rem]">
        {label} ({unit},{' '}
        {t('separats per espais', 'separados por espacios', 'space-separated')})
      </label>
      <input
        id={id}
        value={text}
        aria-invalid={!valid}
        className={`num ${BOX}`}
        onChange={(e) => {
          setText(e.target.value)
          const times = parseTimes(e.target.value)
          if (times !== undefined) {
            onChange(times)
          }
        }}
      />
    </div>
  )
}

function parseTimes(text: string): Array<number> | undefined {
  const parts = text
    .split(/[\s;]+/)
    .filter((p) => p !== '')
    .map(parseNumber)
  const times = parts.filter((p) => p !== undefined)
  const increasing = times.every((t, i) => i === 0 || t > (times[i - 1] ?? t))
  return times.length === parts.length &&
    times.length >= 1 &&
    times.length <= 14 &&
    increasing
    ? times
    : undefined
}

export function TextField({
  label,
  value,
  invalid = false,
  onChange,
}: {
  readonly label: string
  readonly value: string
  readonly invalid?: boolean
  readonly onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.95rem]">
        {label}
      </label>
      <input
        id={id}
        value={value}
        aria-invalid={invalid}
        spellCheck={false}
        autoComplete="off"
        className={`num ${BOX}`}
        onChange={(e) => {
          onChange(e.target.value)
        }}
      />
    </div>
  )
}
