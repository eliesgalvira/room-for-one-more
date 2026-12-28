import { createRng, pick } from '@/domain/rng.ts'
import type { Locale } from '@/lib/locale-context.ts'
import { drillById } from './drills/index.ts'
import type { Problem } from './drills/types.ts'

/** Close to the balance of past papers, in quarter marks. Ten in all. */
const SLOTS: ReadonlyArray<{
  readonly marks: number
  readonly drills: readonly [string, ...Array<string>]
}> = [
  {
    marks: 1.25,
    drills: ['optical-budget', 'optical-reach', 'gem-ports', 'splitter-place'],
  },
  { marks: 0.75, drills: ['access-theory'] },
  {
    marks: 1.5,
    drills: ['two-buckets', 'one-bucket', 'enough-tolerance'],
  },
  {
    marks: 0.75,
    drills: [
      'committed-burst',
      'admission',
      'token-bucket',
      'shaping',
      'jumping-window',
    ],
  },
  {
    marks: 1.25,
    drills: [
      'ring-cut',
      'ring-recover',
      'timed-transfers',
      'two-links',
      'minimum-rates',
    ],
  },
  {
    marks: 1.25,
    drills: [
      'free-places',
      'dimension-link',
      'end-to-end',
      'both-directions',
      'best-mix',
    ],
  },
  {
    marks: 1,
    drills: ['mixed-cell', 'txop', 'aggregation', 'through-the-ap'],
  },
  { marks: 0.75, drills: ['dcf-sequence'] },
  { marks: 0.75, drills: ['slot-by-slot', 'jain-window', 'wifi-theory'] },
  { marks: 0.75, drills: ['ethernet-theory', 'spanning-tree'] },
]

export interface Question {
  readonly id: string
  readonly unit: string
  readonly title: string
  readonly marks: number
  readonly minutes: number
  readonly problem: Problem
}

export function buildPaper(
  seed: number,
  locale: Locale = 'ca',
): ReadonlyArray<Question> {
  const rng = createRng(seed * 7919 + 17)
  return SLOTS.map(({ marks, drills }, i) => {
    const drill = drillById(pick(rng, drills))
    if (drill === undefined) {
      throw new Error(`Slot ${String(i)} names a drill that does not exist`)
    }
    return {
      id: drill.id,
      unit: drill.unit,
      title: drill.title[locale],
      marks,
      minutes: drill.minutes,
      problem: drill.make(createRng(seed * 104729 + i), locale),
    }
  })
}
