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

for (const v of ['sample', 'room', 'lab', 'inspect']) {
  await click('camera')
  await click('look:' + v)
  await shot(v)
}
await click('focus')
await click('shape:Cubo')
await click('speed')
await click('speedPick:50')
await click('play')
await page.locator('#live', { hasText: 'Finalizado' }).waitFor({ timeout: 20000 })
await shot('cube')
for (const v of ['Tensiones', 'Fisuración', 'Sección', 'Comparativo']) {
  await click('view')
  await click('viewPick:' + v)
  await shot(v)
}
await page.setViewportSize({ width: 390, height: 844 })
await click('view')
await click('viewPick:Realista')
await shot('movil')
await click('leftPanel')
await shot('movil2')
await b.close()
