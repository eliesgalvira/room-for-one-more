// Visits every route of a running build in Chromium, across locales, widths,
// and themes. Fails on console errors, page overflow and clipped SVG text.
// Usage: node scripts/walk.ts [base-url] [path ...]   SHOTS=1 keeps PNGs in shots/
import { existsSync, mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import type { Page } from 'playwright'

const base = process.argv[2] ?? 'http://localhost:4173'
const only = process.argv.slice(3)
const widths = (process.env.WIDTHS ?? '1440,1080,390,320')
  .split(',')
  .map(Number)
const themes = (process.env.THEMES ?? 'light,dark').split(',')
const langs = (process.env.LANGS ?? 'ca,es,en').split(',')
const shots = process.env.SHOTS === '1'
if (shots) mkdirSync('shots', { recursive: true })

const local = '/usr/bin/chromium'
const browser = await chromium.launch(
  existsSync(chromium.executablePath()) || !existsSync(local)
    ? {}
    : { executablePath: local },
)
let problems = 0
const report = (where: string, what: string) => {
  problems += 1
  console.log(`${where}: ${what}`)
}

function withLang(path: string, lang: string): string {
  const url = new URL(path, base)
  if (lang === 'ca') {
    url.searchParams.delete('lang')
  } else {
    url.searchParams.set('lang', lang)
  }
  return url.pathname + url.search
}

async function routes(): Promise<Array<string>> {
  const page = await browser.newPage()
  const found = new Set<string>(['/', '/no-such-page'])
  for (const path of found) {
    await page.goto(base + path, { waitUntil: 'networkidle' })
    const links = await page.$$eval('a[href^="/"]', (as) =>
      as.map(
        (a) => (a.getAttribute('href') ?? '/').split('#')[0].split('?')[0],
      ),
    )
    links.forEach((l) => found.add(l || '/'))
  }
  await page.close()
  return [...found]
}

/** Text that sticks out of its SVG or covers other text, and wide pages. */
function layout(page: Page): Promise<Array<string>> {
  return page.evaluate(() => {
    const out: Array<string> = []
    const wide = document.documentElement.scrollWidth - window.innerWidth
    if (wide > 0) out.push(`page overflows by ${String(wide)} px`)
    for (const svg of document.querySelectorAll('svg[role="img"]')) {
      const box = svg.getBoundingClientRect()
      const texts = [...svg.querySelectorAll('text')].map((t) => ({
        name: t.textContent ?? '',
        r: t.getBoundingClientRect(),
      }))
      for (const { name, r } of texts) {
        if (
          r.left < box.left - 1 ||
          r.right > box.right + 1 ||
          r.top < box.top - 2 ||
          r.bottom > box.bottom + 2
        ) {
          out.push(
            `clipped "${name}" in ${svg.getAttribute('aria-label') ?? ''}`,
          )
        }
      }
      texts.forEach((a, i) => {
        for (const b of texts.slice(i + 1)) {
          const x =
            Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
          const y =
            Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
          if (x > 1 && y > 5) {
            out.push(`"${a.name}" overlaps "${b.name}"`)
          }
        }
      })
    }
    // Formulas and tables may scroll inside their box, but nothing may be cut.
    for (const el of document.querySelectorAll('main *:not(input)')) {
      const style = getComputedStyle(el)
      if (
        (style.overflowX === 'hidden' || style.overflowX === 'clip') &&
        el.scrollWidth > el.clientWidth + 1 &&
        el.clientWidth > 1
      ) {
        out.push(`cut "${(el.textContent ?? '').slice(0, 40)}"`)
      }
    }
    for (const el of document.querySelectorAll('[role="math"]')) {
      if (el.scrollWidth > el.clientWidth + 1) {
        out.push(
          `formula wider than the page by ${String(el.scrollWidth - el.clientWidth)}: ${el.querySelector('annotation')?.textContent ?? ''}`,
        )
      }
    }
    for (const el of document.querySelectorAll('.katex-error')) {
      out.push(`KaTeX error ${el.textContent ?? ''}`)
    }
    return out
  })
}

const SKIP_BTN =
  /^(Same problem|Go to paper|Repeat|Hand it in|Mateix problema|Ves a l'examen|Repeteix|Lliura|Mismo problema|Ir al examen|Repetir|Entregar)/

/** Presses every control in the page, checking the layout after each. */
async function play(page: Page, where: string) {
  const sliders = page.locator('main input[type=range]')
  for (let i = 0; i < (await sliders.count()); i += 1) {
    for (const key of ['End', 'Home']) {
      await sliders.nth(i).press(key)
      for (const issue of await layout(page)) {
        report(`${where} slider ${String(i)} ${key}`, issue)
      }
    }
  }
  const buttons = page.locator(
    'main button:enabled:visible, main label:has(input[type=radio])',
  )
  for (let i = 0; i < Math.min(await buttons.count(), 160); i += 1) {
    const btn = buttons.nth(i)
    const name = (await btn.textContent())?.trim() ?? ''
    if (SKIP_BTN.test(name)) continue
    const controls = await btn.getAttribute('aria-controls')
    await btn.click()
    for (const issue of await layout(page)) {
      report(`${where} after "${name}"`, issue)
    }
    if (controls === 'lesson-toc-popover') {
      await btn.click()
    }
  }
}

const targets = only.length > 0 ? only : await routes()
console.log(`${String(targets.length)} routes x ${langs.join(',')}`)
for (const lang of langs) {
  for (const theme of themes) {
    for (const width of widths) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        reducedMotion: 'reduce',
      })
      await context.addCookies([{ name: 'theme', value: theme, url: base }])
      for (const path of targets) {
        const url = withLang(path, lang)
        const where = `${url} ${String(width)} ${theme}`
        const page = await context.newPage()
        page.on('pageerror', (e) => report(where, e.message))
        page.on('console', (m) => {
          if (m.type() === 'error' || m.type() === 'warning') {
            report(where, m.text())
          }
        })
        await page.goto(base + url, { waitUntil: 'networkidle' })
        await page.evaluate(() => document.fonts.ready)
        const docLang = await page.evaluate(() => document.documentElement.lang)
        if (docLang !== lang) {
          report(where, `expected html[lang="${lang}"], got "${docLang}"`)
        }
        for (const issue of await layout(page)) report(where, issue)
        if (shots) {
          const name = path.replace(/\W+/g, '_').replace(/^_|_$/g, '') || 'home'
          await page.screenshot({
            path: `shots/${name}-${lang}-${String(width)}-${theme}.png`,
            fullPage: true,
          })
        }
        await play(page, where)
        await page.close()
      }
      await context.close()
    }
  }
}
await browser.close()
console.log(problems === 0 ? 'clean' : `${String(problems)} problems`)
process.exitCode = problems === 0 ? 0 : 1
