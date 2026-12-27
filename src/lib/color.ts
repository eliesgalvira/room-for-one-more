/** The ink that reads on a filled mark: `var(--s2)` gives `var(--on-s2)`. */
export function inkOn(fill: string): string {
  return fill.replace('--', '--on-')
}
