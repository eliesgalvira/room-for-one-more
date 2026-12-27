import { useId, type ReactNode } from 'react'

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  onChange,
}: {
  readonly label: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly step?: number
  readonly format: (value: number) => string
  readonly onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3 text-[0.95rem]">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id} className="num font-semibold whitespace-nowrap">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        style={{ '--fill': `${String(((value - min) / (max - min)) * 100)}%` }}
        onChange={(e) => {
          onChange(Number(e.target.value))
        }}
      />
    </div>
  )
}

export function Segmented<V extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string
  readonly value: V
  readonly options: ReadonlyArray<{ readonly value: V; readonly label: string }>
  readonly onChange: (value: V) => void
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-[0.95rem]">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => {
              onChange(o.value)
            }}
            className="min-h-10 rounded-md border border-edge bg-raised px-3 py-1 text-[0.95rem] leading-tight font-medium hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-bg"
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function Button({
  children,
  onClick,
  primary = false,
  disabled = false,
  label,
}: {
  readonly children: ReactNode
  readonly onClick: () => void
  readonly primary?: boolean
  readonly disabled?: boolean
  /** Spoken name, when the visible text repeats on the page. */
  readonly label?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`min-h-10 rounded-md border px-4 py-1.5 text-[1rem] leading-tight font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${
        primary
          ? 'border-brand bg-brand text-[#14181d] hover:brightness-95'
          : 'border-edge bg-raised hover:border-ink'
      }`}
    >
      {children}
    </button>
  )
}

export function Controls({ children }: { readonly children: ReactNode }) {
  return (
    <div className="grid items-end gap-x-8 gap-y-4 sm:grid-cols-2">
      {children}
    </div>
  )
}

export function Actions({ children }: { readonly children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>
}
