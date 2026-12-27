import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '@/App.tsx'
import { DRILLS } from '@/content/drills/index.ts'
import { UNITS } from '@/content/units.ts'

function render(url: string): string {
  return renderToString(
    <MemoryRouter initialEntries={[url]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}

function visibleText(html: string): string {
  return html
    .replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

const ROUTES = [
  '/',
  ...UNITS.map((u) => u.path),
  '/drills',
  ...DRILLS.map((d) => `/drills/${d.id}`),
  '/reference',
  '/nowhere',
]

describe.each(ROUTES)('%s', (url) => {
  const html = render(url)
  const text = visibleText(html)

  it('renders one heading and clean text', () => {
    expect(html.match(/<h1\b/g)?.length).toBe(1)
    expect(html).not.toContain('katex-error')
    expect(text).not.toMatch(/NaN|undefined|Infinity|\$|\*\*|\\[a-z]/)
    expect(text).not.toMatch(/[—–“”‘’]/)
  })
})

it('links only to routes that exist', () => {
  const known = new Set(ROUTES.concat('/mock'))
  for (const url of ROUTES) {
    for (const [, href = ''] of render(url).matchAll(/href="(\/[^"#?]*)/g)) {
      expect(known, `${url} links to ${href}`).toContain(href)
    }
  }
})
