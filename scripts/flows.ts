// Sits a mock final, follows seeds through reload/back/forward, and verifies
// language switcher persistence, TOC links, and dark/light themes.
// Usage: node scripts/flows.ts [base-url]
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const base = process.argv[2] ?? 'http://localhost:4173'
const local = '/usr/bin/chromium'
const browser = await chromium.launch(
  existsSync(chromium.executablePath()) || !existsSync(local)
    ? {}
    : { executablePath: local },
)
const context = await browser.newContext({ baseURL: base })
const page = await context.newPage()
page.setDefaultTimeout(10_000)
page.on('pageerror', (e) => {
  throw e
})

const expectLang = (lang: string) =>
  page.waitForFunction((want) => document.documentElement.lang === want, lang)

// Default locale is Catalan (ca), clean URL.
await page.goto('/mock?paper=3')
await expectLang('ca')
await page.getByRole('button', { name: "Comença l'examen 3" }).click()
const status = page.getByText(/apartats respostos/)
assert.match((await status.textContent()) ?? '', /^0 de \d+/)
for (const field of await page.locator('main ol input').all()) {
  await field.fill('1,5')
}
const before = await status.textContent()
await page.reload()
assert.equal(await status.textContent(), before, 'answers survive a reload')

// Switch to Spanish mid-paper: keeps answers and paper=3.
await page.locator('header a[lang="es"]').click()
await page.waitForURL(/\?paper=3&lang=es|\?lang=es&paper=3/)
await expectLang('es')
await page.getByRole('button', { name: 'Entregar' }).click()
await page.getByText('sobre 10').waitFor()
await page.getByText(/^Terminado en/).waitFor()
await page.getByRole('button', { name: 'Ir al examen 4' }).click()
assert.match(page.url(), /lang=es/, 'lang=es preserved across paper change')
await page.getByRole('button', { name: 'Empezar el examen 4' }).waitFor()
await page.goBack()
await page.getByText('sobre 10').waitFor()
await page.getByRole('button', { name: 'Repetir el examen 3' }).click()
await page.getByRole('button', { name: 'Empezar el examen 3' }).waitFor()

// Drill flow in English: preserves lang=en across seed changes and back/forward.
await page.goto('/drills/two-buckets?seed=5&lang=en')
await expectLang('en')
const statement = page.locator('main')
const five = await statement.innerText()
const settles = (same: boolean) =>
  page.waitForFunction(
    ([text, want]) =>
      (document.querySelector('main')?.innerText === text) === want,
    [five, same] as const,
  )
await page.getByRole('button', { name: 'Same problem, new numbers' }).click()
await settles(false)
assert.match(page.url(), /lang=en/, 'lang=en preserved on new drill seed')
await page.goBack()
await settles(true)
await page.goForward()
await settles(false)

// Desktop TOC links preserve ?lang=es and highlight stepped rail.
await page.setViewportSize({ width: 1440, height: 900 })
await page.goto('/policing?lang=es')
await page.locator('aside a[data-toc-id="practice"]').click()
assert.match(page.url(), /\/policing\?lang=es#practice$/)
await expectLang('es')
await page.locator('aside svg[data-toc-track="true"]').waitFor()

// Mobile TOC drawer preserves ?lang=en.
await page.setViewportSize({ width: 390, height: 844 })
await page.goto('/access?lang=en')
await page.locator('button[aria-controls="lesson-toc-popover"]').click()
await page.locator('#lesson-toc-popover a[data-toc-id="practice"]').click()
assert.match(page.url(), /\/access\?lang=en#practice$/)
await expectLang('en')

// Language toggle & theme toggle persistence on Home.
await page.setViewportSize({ width: 1280, height: 800 })
await page.goto('/')
await page.locator('header a[lang="es"]').click()
await page.waitForURL(/\?lang=es$/)
await expectLang('es')
assert.equal(
  await page.locator('header a[lang="es"]').getAttribute('aria-current'),
  'true',
)
await page.reload()
await expectLang('es')
await page.locator('header a[lang="ca"]').click()
await expectLang('ca')
assert.equal(new URL(page.url()).searchParams.get('lang'), null)

await page.keyboard.press('Tab')
const focus = await page.evaluate(() => document.activeElement?.textContent)
console.log(`first stop of the keyboard: ${focus ?? ''}`)
const theme = () =>
  page.evaluate(() => document.documentElement.getAttribute('data-theme'))
const was = await theme()
await page.locator('header button').click()
const now = await theme()
assert.notEqual(now, was)
await page.reload()
assert.equal(await theme(), now, 'the theme survives a reload')

await browser.close()
console.log('flows ok')
