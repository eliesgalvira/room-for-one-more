import { describe, expect, it } from 'vitest'
import { buildSteppedPath } from './toc-rail.ts'

describe('buildSteppedPath', () => {
  it('draws a straight vertical rail for flat depth-1 headings', () => {
    const result = buildSteppedPath([
      { top: 6, bottom: 26, depth: 1 },
      { top: 38, bottom: 58, depth: 1 },
    ])
    expect(result).toEqual({
      width: 4.5,
      d: 'M1.5 6L1.5 26L1.5 38L1.5 58',
    })
  })

  it('steps inward and outward with diagonal connectors for nested headings', () => {
    const result = buildSteppedPath([
      { top: 6, bottom: 26, depth: 1 },
      { top: 38, bottom: 58, depth: 2 },
      { top: 70, bottom: 110, depth: 2 },
      { top: 122, bottom: 142, depth: 1 },
    ])
    expect(result).toEqual({
      width: 16.5,
      d: 'M1.5 6L1.5 26L13.5 38L13.5 58L13.5 70L13.5 110L1.5 122L1.5 142',
    })
  })
})
