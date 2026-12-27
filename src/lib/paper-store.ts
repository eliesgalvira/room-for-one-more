import type { Answer } from '@/content/drills/grade.ts'

export interface PaperState {
  readonly startedAt: number
  readonly finishedAt: number | undefined
  /** One list of answers per question. */
  readonly answers: ReadonlyArray<ReadonlyArray<Answer>>
}

const key = (seed: number) => `paper-${String(seed)}`

function isAnswer(value: unknown): value is Answer {
  return (
    typeof value === 'object' &&
    value !== null &&
    'text' in value &&
    typeof value.text === 'string' &&
    'picks' in value &&
    Array.isArray(value.picks) &&
    value.picks.every((p) => typeof p === 'number')
  )
}

/** A paper in progress survives a reload of its tab. */
export function loadPaper(seed: number): PaperState | undefined {
  const text = sessionStorage.getItem(key(seed))
  if (text === null) {
    return undefined
  }
  const data: unknown = JSON.parse(text)
  if (
    typeof data !== 'object' ||
    data === null ||
    !('startedAt' in data) ||
    typeof data.startedAt !== 'number' ||
    !('answers' in data) ||
    !Array.isArray(data.answers)
  ) {
    return undefined
  }
  const answers = data.answers.map((q: unknown) =>
    Array.isArray(q) ? q.filter(isAnswer) : [],
  )
  const finishedAt =
    'finishedAt' in data && typeof data.finishedAt === 'number'
      ? data.finishedAt
      : undefined
  return { startedAt: data.startedAt, finishedAt, answers }
}

export function savePaper(seed: number, state: PaperState): void {
  sessionStorage.setItem(key(seed), JSON.stringify(state))
}

export function clearPaper(seed: number): void {
  sessionStorage.removeItem(key(seed))
}
