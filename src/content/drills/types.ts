import type { Rng } from '@/domain/rng.ts'
import type { Locale, Localized } from '@/lib/locale-context.ts'

export type Check =
  | {
      readonly kind: 'number'
      readonly answer: number
      readonly unit: string
      /** Accepted relative error. */
      readonly within?: number
    }
  | {
      readonly kind: 'choice'
      readonly options: ReadonlyArray<string>
      readonly correct: number
    }
  | {
      readonly kind: 'multi'
      readonly options: ReadonlyArray<string>
      readonly correct: ReadonlyArray<number>
    }
  | { readonly kind: 'text'; readonly answer: string; readonly hint: string }
  | {
      /** Marked by the reader against the points a full answer makes. */
      readonly kind: 'open'
      readonly points: ReadonlyArray<string>
    }

export interface SolutionStep {
  readonly do: string
  readonly eq?: string
}

export interface Part {
  readonly ask: string
  readonly check: Check
  readonly solution: ReadonlyArray<SolutionStep>
}

export interface Problem {
  readonly statement: ReadonlyArray<string>
  readonly table?: {
    readonly caption: string
    readonly head: ReadonlyArray<string>
    readonly rows: ReadonlyArray<ReadonlyArray<string>>
  }
  readonly parts: ReadonlyArray<Part>
}

export interface Drill {
  readonly id: string
  readonly unit: string
  readonly title: Localized
  readonly asks: Localized
  readonly minutes: number
  readonly make: (rng: Rng, locale: Locale) => Problem
}

export function number(answer: number, unit: string, within = 0.01): Check {
  return { kind: 'number', answer, unit, within }
}

/** For counts and clock readings, where close is wrong. */
export function exact(answer: number, unit: string): Check {
  return number(answer, unit, 0)
}

/** Shuffles a pool and keeps `count` questions. */
export function sample<T>(
  rng: Rng,
  pool: ReadonlyArray<T>,
  count: number,
): Array<T> {
  return pool
    .map((item) => ({ item, key: rng() }))
    .sort((a, b) => a.key - b.key)
    .slice(0, count)
    .map(({ item }) => item)
}

/** A choice question whose first option is the right one before shuffling. */
export function choose(
  rng: Rng,
  ask: string,
  options: readonly [string, ...Array<string>],
  why: string,
): Part {
  const shuffled = sample(rng, options, options.length)
  return {
    ask,
    check: {
      kind: 'choice',
      options: shuffled,
      correct: shuffled.indexOf(options[0]),
    },
    solution: [{ do: why }],
  }
}

export function open(ask: string, points: ReadonlyArray<string>): Part {
  return { ask, check: { kind: 'open', points }, solution: [] }
}

/** Draws again until the numbers make a problem worth solving. */
export function until<T>(make: () => T, good: (value: T) => boolean): T {
  for (let i = 0; i < 20_000; i += 1) {
    const value = make()
    if (good(value)) {
      return value
    }
  }
  throw new Error('No draw makes a problem worth solving')
}
