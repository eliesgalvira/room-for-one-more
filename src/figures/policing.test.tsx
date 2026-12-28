import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { leakyBucket } from '@/domain/policing.ts'
import { BucketFlow, BucketTable } from './policing.tsx'

/** What the flow and the table say about the last of `times`. */
function shown(times: ReadonlyArray<number>, increment: number, limit: number) {
  const steps = leakyBucket(times, increment, limit)
  const step = steps.at(-1)
  if (step === undefined) throw new Error('no packets')
  const lines = (html: string, tag: string) =>
    [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>(.*?)</${tag}>`, 'g'))].map(
      (m) =>
        (m[1] ?? '')
          .replace(/<[^>]+>/g, '')
          .replace(/&#x27;/g, "'")
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>'),
    )
  return {
    flow: lines(
      renderToString(<BucketFlow step={step} params={{ increment, limit }} />),
      'text',
    ),
    row: lines(
      renderToString(
        <BucketTable
          steps={steps}
          second={undefined}
          active={undefined}
          onPick={() => undefined}
        />,
      ),
      'td',
    ).slice(-5),
  }
}

it('keeps a packet exactly on the limit inside it', () => {
  const { flow, row } = shown([0, 0.99994], 4, 3.00006)
  expect(flow).toContain("X' = 4 − (0.99994 − 0) = 3.00006")
  expect(flow).toContain('0 ≤ 3.00006 ≤ 3.00006')
  expect(flow).toContain('X = 3.00006 + 4 = 7.00006')
  expect(flow).toContain('LCT = 0.99994')
  expect(row).toEqual(['0.99994', '3.00006', 'Tolerat', '7.00006', '0.99994'])
})

it('shows the arrival that makes a packet just regular', () => {
  const { flow, row } = shown([0, 4.00001], 4, 3)
  expect(flow).toContain("X' = 4 − (4.00001 − 0) = −0.00001")
  expect(flow).toContain('−0.00001 < 0')
  expect(flow).toContain('LCT = 4.00001')
  expect(row).toEqual(['4.00001', '−0.00001', 'Regular', '4', '4.00001'])
})
