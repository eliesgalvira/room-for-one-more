// Sits a mock final and follows seeds through reload, back and forward.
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

await page.goto('/mock?paper=3')
await page.getByRole('button', { name: 'Start paper 3' }).click()
const status = page.getByText(/parts answered/)
assert.match((await status.textContent()) ?? '', /^0 of \d+/)
for (const field of await page.locator('main ol input').all()) {
  await field.fill('1,5')
}
const before = await status.textContent()
await page.reload()
assert.equal(await status.textContent(), before, 'answers survive a reload')
await page.getByRole('button', { name: 'Hand it in' }).click()
await page.getByText('out of 10').waitFor()
await page.getByText(/^Finished in/).waitFor()
await page.getByRole('button', { name: 'Go to paper 4' }).click()
await page.getByRole('button', { name: 'Start paper 4' }).waitFor()
await page.goBack()
await page.getByText('out of 10').waitFor()
await page.getByRole('button', { name: 'Repeat paper 3' }).click()
await page.getByRole('button', { name: 'Start paper 3' }).waitFor()

await page.goto('/drills/two-buckets?seed=5')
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
await page.goBack()
await settles(true)
await page.goForward()
await settles(false)

await page.goto('/')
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
