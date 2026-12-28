import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '@/App.tsx'
import { DRILLS } from '@/content/drills/index.ts'
import { UNITS } from '@/content/units.ts'
import { LOCALES, localizedPath } from '@/lib/locale-context.ts'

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

describe.each(LOCALES)('locale %s', (locale) => {
  describe.each(ROUTES)('%s', (route) => {
    const url = localizedPath(route, locale)
    const html = render(url)
    const text = visibleText(html)

    it('renders one heading and clean text', () => {
      expect(html.match(/<h1\b/g)?.length).toBe(1)
      expect(html).not.toContain('katex-error')
      expect(text).not.toMatch(/NaN|undefined|Infinity|\$|\*\*|\\[a-z]/)
      expect(text).not.toMatch(/[—–“”‘’]/)
    })
  })
})

it('links only to routes that exist and preserves locale', () => {
  const known = new Set(ROUTES.concat('/mock'))
  for (const locale of LOCALES) {
    for (const route of ROUTES) {
      const url = localizedPath(route, locale)
      for (const match of render(url).matchAll(/<a\b([^>]*)>/g)) {
        const attrs = match[1] ?? ''
        const href = /href="([^"]+)"/.exec(attrs)?.[1]
        if (href === undefined || !href.startsWith('/')) continue
        const parsed = new URL(href.replace(/&amp;/g, '&'), 'http://local')
        expect(known, `${url} links to ${parsed.pathname}`).toContain(
          parsed.pathname,
        )
        // Explicit header language-switcher links carry a lang attribute.
        if (/\blang="(?:ca|es|en)"/.test(attrs)) continue
        const expectedLang = locale === 'ca' ? null : locale
        expect(
          parsed.searchParams.get('lang'),
          `${url} link ${href} lost locale ${locale}`,
        ).toBe(expectedLang)
      }
    }
  }
})
