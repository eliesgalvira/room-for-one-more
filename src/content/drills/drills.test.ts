import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { buildPaper } from '@/content/mock.ts'
import { contains, parseIp, parsePrefix } from '@/domain/ip.ts'
import { createRng } from '@/domain/rng.ts'
import { LOCALES } from '@/lib/locale-context.ts'
import { BLANK, grade } from './grade.ts'
import { DRILLS, drillById } from './index.ts'
import type { Part, Problem } from './types.ts'

const SEEDS = Array.from({ length: 150 }, (_, i) => i + 1)
const LOCALE_SEEDS = [1, 2, 3, 7, 13, 29, 42, 99]

function texts(p: Problem): Array<string> {
  return [
    ...p.statement,
    ...(p.table?.rows.flat() ?? []),
    ...(p.table?.head ?? []),
    ...(p.table?.caption !== undefined ? [p.table.caption] : []),
    ...p.parts.flatMap((part) => [
      part.ask,
      ...part.solution.map((s) => s.do),
      ...(part.check.kind === 'choice' || part.check.kind === 'multi'
        ? part.check.options
        : []),
      ...(part.check.kind === 'open' ? part.check.points : []),
    ]),
  ]
}

function perfect(part: Part) {
  const { check } = part
  switch (check.kind) {
    case 'number':
      // Two decimals, or three figures for small values: what one writes.
      return {
        text:
          Math.abs(check.answer) < 1
            ? check.answer.toPrecision(3)
            : check.answer.toFixed(2),
        picks: [],
      }
    case 'choice':
      return { text: '', picks: [check.correct] }
    case 'multi':
      return { text: '', picks: check.correct }
    case 'text':
      return { text: ` ${check.answer.toUpperCase()} `, picks: [] }
    case 'open':
      return { text: 'x', picks: check.points.map((_, i) => i) }
  }
}

function answerSignature(problem: Problem) {
  return problem.parts.map((part) => {
    const { check } = part
    switch (check.kind) {
      case 'number':
        return { kind: check.kind, answer: check.answer }
      case 'choice':
        return {
          kind: check.kind,
          count: check.options.length,
          correct: check.correct,
        }
      case 'multi':
        return {
          kind: check.kind,
          count: check.options.length,
          correct: check.correct,
        }
      case 'text':
        return { kind: check.kind, answer: check.answer }
      case 'open':
        return { kind: check.kind, count: check.points.length }
    }
  })
}

describe.each(DRILLS.map((d) => [d.id, d] as const))('%s', (_, drill) => {
  it('is well formed for every seed in default locale', () => {
    for (const seed of SEEDS) {
      const problem = drill.make(createRng(seed), 'ca')
      for (const text of texts(problem)) {
        expect(text, `seed ${String(seed)}`).not.toMatch(
          /NaN|undefined|Infinity|[—–“”‘’]/,
        )
        expect(text.split('$').length % 2, text).toBe(1)
      }
      for (const part of problem.parts) {
        for (const step of part.solution) {
          if (step.eq !== undefined) {
            expect(step.eq).not.toMatch(/NaN|undefined|Infinity/)
            expect(() =>
              katex.renderToString(step.eq ?? '', { strict: 'ignore' }),
            ).not.toThrow()
          }
        }
        if (part.check.kind === 'choice' || part.check.kind === 'multi') {
          const { options } = part.check
          expect(new Set(options).size).toBe(options.length)
        }
        if (part.check.kind === 'choice') {
          expect(part.check.options[part.check.correct]).toBeDefined()
        }
        expect(grade(part, perfect(part)), `${String(seed)} ${part.ask}`).toBe(
          1,
        )
        expect(grade(part, BLANK)).toBe(0)
      }
    }
  })

  it('is well formed and answer-identical across ca, es, and en', () => {
    for (const seed of LOCALE_SEEDS) {
      const base = answerSignature(drill.make(createRng(seed), 'ca'))
      for (const locale of LOCALES) {
        const problem = drill.make(createRng(seed), locale)
        expect(
          answerSignature(problem),
          `${drill.id} seed ${String(seed)} locale ${locale}`,
        ).toEqual(base)
        for (const text of texts(problem)) {
          expect(text, `${locale} seed ${String(seed)}`).not.toMatch(
            /NaN|undefined|Infinity|[—–“”‘’]/,
          )
          expect(text.split('$').length % 2, text).toBe(1)
        }
        for (const part of problem.parts) {
          for (const step of part.solution) {
            if (step.eq !== undefined) {
              expect(step.eq).not.toMatch(/NaN|undefined|Infinity/)
              expect(() =>
                katex.renderToString(step.eq ?? '', { strict: 'ignore' }),
              ).not.toThrow()
            }
          }
        }
      }
    }
  })

  it('finds a problem for seeds nobody has tried', () => {
    for (let seed = 1000; seed < 3000; seed += 1) {
      expect(drill.make(createRng(seed), 'ca').parts.length).toBeGreaterThan(0)
    }
  })
})

it('gives no marks for ticking points of an unanswered question', () => {
  const part: Part = {
    ask: 'Why?',
    check: { kind: 'open', points: ['one', 'two'] },
    solution: [],
  }
  expect(grade(part, { text: ' ', picks: [0, 1] })).toBe(0)
  expect(grade(part, { text: 'because', picks: [0] })).toBe(0.5)
})

// These two once ran out of backoff draws and took the page down.
it('survives runs that keep colliding', () => {
  expect(
    drillById('dcf-sequence')?.make(createRng(1650), 'ca').parts,
  ).toHaveLength(3)
  expect(buildPaper(9216, 'ca')).toHaveLength(10)
})

it('prints rates that give back the exact increment', () => {
  for (const locale of LOCALES) {
    for (const seed of SEEDS.slice(0, 30)) {
      for (const [id, bits] of [
        ['two-buckets', () => 12],
        [
          'one-bucket',
          (t: string) =>
            (Number(/(?:of|de) (\d+) bytes/.exec(t)?.[1]) * 8) / 1000,
        ],
      ] as const) {
        const { statement, parts } = drillById(id)?.make(
          createRng(seed),
          locale,
        ) ?? {
          statement: [],
          parts: [],
        }
        const text = statement.join(' ')
        const rates = [...text.matchAll(/([\d.]+) Mbit\/s/g)].map((m) =>
          Number(m[1]),
        )
        expect(rates.length).toBeGreaterThan(0)
        rates.forEach((rate, i) => {
          const check = parts[i]?.check
          expect(check?.kind === 'number' && check.answer).toBeCloseTo(
            bits(text) / rate,
            9,
          )
        })
      }
    }
  }
})

it('never gives a host the network or the broadcast address', () => {
  for (const locale of LOCALES) {
    for (const seed of SEEDS.slice(0, 50)) {
      const { statement, parts } = drillById('subnet-facts')?.make(
        createRng(seed),
        locale,
      ) ?? { statement: [], parts: [] }
      const [, host = '', length = ''] =
        /\*\*([\d.]+)\/(\d+)\*\*/.exec(statement[0] ?? '') ?? []
      const ends = parts
        .slice(0, 2)
        .map((p) => (p.check.kind === 'text' ? p.check.answer : ''))
      expect(ends).not.toContain(host)
      const net = parsePrefix(`${ends[0] ?? ''}/${length}`)
      expect(net !== undefined && contains(net, parseIp(host) ?? 0)).toBe(true)
    }
  }
})

it('builds ten-mark papers without repeating a drill', () => {
  for (const locale of LOCALES) {
    for (const seed of SEEDS.slice(0, 50)) {
      const paper = buildPaper(seed, locale)
      expect(paper.reduce((s, q) => s + q.marks, 0)).toBe(10)
      expect(new Set(paper.map((q) => q.id)).size).toBe(paper.length)
    }
  }
})
