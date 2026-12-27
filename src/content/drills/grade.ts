import { parseNumber } from '@/lib/parse.ts'
import type { Part, Problem } from './types.ts'

export interface Answer {
  readonly text: string
  /** Chosen options, or the points ticked in an open question. */
  readonly picks: ReadonlyArray<number>
}

export const BLANK: Answer = { text: '', picks: [] }

const plain = (text: string) => text.toLowerCase().replace(/[\s\-–>→,]/g, '')

/** Share of the part that is right, from 0 to 1. */
export function grade(part: Part, answer: Answer): number {
  const { check } = part
  if (!answered(part, answer)) {
    return 0
  }
  switch (check.kind) {
    case 'number': {
      const value = parseNumber(answer.text)
      if (value === undefined) {
        return 0
      }
      const room = Math.max(
        Math.abs(check.answer) * (check.within ?? 0.01),
        1e-6,
      )
      return Math.abs(value - check.answer) <= room ? 1 : 0
    }
    case 'choice':
      return answer.picks[0] === check.correct ? 1 : 0
    case 'multi': {
      const missed = check.correct.filter((c) => !answer.picks.includes(c))
      const extra = answer.picks.filter((c) => !check.correct.includes(c))
      const mistakes = missed.length + extra.length
      return mistakes === 0 ? 1 : mistakes === 1 ? 0.5 : 0
    }
    case 'text':
      return plain(answer.text) === plain(check.answer) ? 1 : 0
    case 'open':
      return answer.picks.length / check.points.length
  }
}

export function gradeProblem(
  problem: Problem,
  answers: ReadonlyArray<Answer>,
): number {
  const total = problem.parts.reduce(
    (s, part, i) => s + grade(part, answers[i] ?? BLANK),
    0,
  )
  return total / problem.parts.length
}

export function answered(part: Part, answer: Answer): boolean {
  return part.check.kind === 'choice' || part.check.kind === 'multi'
    ? answer.picks.length > 0
    : answer.text.trim() !== ''
}
