/** Reads 3.5, 3,5 and −3.5 alike. */
export function parseNumber(text: string): number | undefined {
  const clean = text.trim().replace(',', '.').replace('−', '-')
  const value = Number(clean)
  return clean === '' || !Number.isFinite(value) ? undefined : value
}
