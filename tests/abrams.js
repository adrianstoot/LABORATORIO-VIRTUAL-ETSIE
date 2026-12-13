import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
const f = process.env.LOCALAPPDATA + '/ms-playwright/chromium-1223/chrome-win64/chrome.exe'
const b = await chromium.launch({ channel: 'chromium', executablePath: existsSync(f) ? f : undefined })
const page = await b.newPage({ viewport: { width: +process.argv[2] || 1440, height: +process.argv[3] || 900 } })
page.on('pageerror', (e) => {
  console.error(e)
  process.exitCode = 1
})
page.on('console', (e) => {
  if (e.type() !== 'debug') console.log(e.text().slice(0, 2000))
})
page.on('response', (e) => {
  if (e.status() >= 400) console.log(e.url(), e.status())
})
await page.goto(process.env.URL || 'http://127.0.0.1:5173/')
const shot = async (n) => {
  await page.waitForTimeout(360)
  await page.screenshot({ path: 'output/playwright/' + n + '.jpg', quality: 94 })
}
await page.waitForSelector('[data-hdr=ready]', { timeout: 6000 }).catch(() => {})
await page.evaluate(() => document.fonts.ready)

page.setDefaultTimeout(7500)
const click = (k) =>
  page
    .locator('[data-a="' + k + '"]:visible')
    .first()
    .click()
const test = async (k) => {
  await click('test')
  await click('testPick:' + k)
}

await test('H04')
await shot('cone0')
for (const i of [0, 1, 4, 6, 7, 8, 9]) {
  await click('phase:' + i)
  await page.waitForTimeout(i === 1 ? 1500 : i === 7 ? 1050 : i === 8 ? 1900 : i === 9 ? 2700 : 1630)
  if ((await page.locator('#live').innerText()) === 'En curso') await click('play')
  await shot('cone' + (i + 1))
}
await click('report')
await shot('coneReport')
console.log(await page.locator('#analysis').innerText())
await b.close()
