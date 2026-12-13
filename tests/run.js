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
const go = async () => {
  await click('start')
  await page.locator('#live', { hasText: 'Finalizado' }).waitFor({ timeout: 26000 })
}
await click('speed')
await click('speedPick:50')
for (const id of ['H01', 'H02', 'H03', 'H04', 'A01', 'A02', 'A03']) {
  if (id !== 'H01') await test(id)
  await shot(id + 'a')
  await go()
  await shot(id + 'b')
  console.log(id, await page.locator('#maxF').innerText(), await page.locator('#status').innerText())
  if (id === 'H01' || id === 'A03' || id === 'H04') {
    await click('report')
    await shot(id + 'r')
    for (const k of ['csv', 'pdf']) {
      const [dl] = await Promise.all([page.waitForEvent('download'), click(k)])
      await dl.saveAs('output/playwright/' + id + '.' + k)
    }
    await click('close')
  }
}
await click('archive')
await shot('gallery')
await b.close()
