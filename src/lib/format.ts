/** Fixed decimals with a real minus sign. */
export function fix(value: number, digits = 2): string {
  const text = value.toFixed(digits)
  const zero = Number(text) === 0
  return (zero ? text.replace('-', '') : text).replace('-', '−')
}

/** At most `digits` decimals, trailing zeros dropped. */
export function trim(value: number, digits = 2): string {
  return fix(Number(value.toFixed(digits)), digits).replace(/\.?0+$/, (m) =>
    m.startsWith('.') ? '' : digits === 0 ? m : '',
  )
}

/** Four decimals, or more when they would hide which side of a limit. */
export function tell(value: number, limits: ReadonlyArray<number>): string {
  let digits = 4
  while (
    digits < 9 &&
    limits.some(
      (l) =>
        Math.abs(value - l) > 1e-9 && trim(value, digits) === trim(l, digits),
    )
  ) {
    digits += 1
  }
  return trim(value, digits)
}

export function percent(value: number, digits = 1): string {
  return `${fix(value * 100, digits)}%`
}

/** For LaTeX, where the minus must stay ASCII. */
export function tn(value: number, digits = 2): string {
  return trim(value, digits).replace('−', '-')
}

export function list(items: ReadonlyArray<string | number>): string {
  const all = items.map(String)
  const last = all.at(-1) ?? ''
  return all.length < 2 ? last : `${all.slice(0, -1).join(', ')} and ${last}`
}

/** "1 frame", "2 frames". */
export function plural(value: number, noun: string): string {
  return `${String(value)} ${noun}${value === 1 ? '' : 's'}`
}
