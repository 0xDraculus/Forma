import { chromium } from 'playwright-core'
import { AxeBuilder } from '@axe-core/playwright'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  channel: 'msedge',
  headless: true,
  args: ['--disable-background-networking'],
})
try {
  await mkdir('test-results', { recursive: true })
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 910 },
    offline: true,
    reducedMotion: 'reduce',
  })
  const page = await ctx.newPage()
  page.setDefaultTimeout(3000)
  page.on('console', (msg) => {
    if (msg.type() !== 'debug') console.log(msg.text().slice(0, 300))
  })
  page.on('pageerror', (error) => console.log(error.message))
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) throw Error('Unexpected remote request')
  })
  const url = pathToFileURL(resolve('dist/index.html')).href
  await page.goto(url)
  await page.waitForTimeout(450)
  console.log((await page.locator('body').innerText()).slice(0, 850))
  for (const [hash, w, h] of [
    ['overview', 1440, 910],
    ['overview', 1280, 800],
    ['overview', 390, 844],
    ['sports', 1440, 910],
    ['daily', 1280, 800],
    ['study', 1280, 800],
    ['work', 1280, 800],
    ['health', 1280, 800],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await page.goto(url + '#' + hash)
    await page.waitForTimeout(490)
    await page.screenshot({ path: 'test-results/' + hash + w + '.png', fullPage: w < 500 })
    if (hash === 'overview' && w !== 1440) continue
    try {
      const axe = await new AxeBuilder({ page })
        .setLegacyMode()
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze()
      console.log(
        hash,
        JSON.stringify(
          axe.violations.map((v) => [
            v.id,
            v.nodes.map((n) => n.target).slice(0, 6),
            v.nodes[0].failureSummary,
          ]),
        ),
      )
    } catch (e) {
      console.log('axe:', e.message.slice(0, 100))
    }
  }
  for (const name of ['overview', 'daily', 'work', 'health', 'study', 'sports']) {
    await page.goto(url + '#' + name)
    await page.waitForTimeout(500)
    for (const w of [320, 360, 390, 430, 700, 740, 820, 900, 1052, 1165, 1280]) {
      await page.setViewportSize({ width: w, height: 810 })
      await page.waitForTimeout(40)
      const extra = await page.evaluate(() => [
        document.body.scrollWidth - innerWidth,
        ...[...document.querySelectorAll('button,.panel,.water,.dock,.heading,.row')]
          .filter(
            (el) =>
              !el.matches('.planner,.workoutPanel,.dayStrip') &&
              el.clientWidth > 0 &&
              el.scrollWidth > el.clientWidth + 3,
          )
          .map((el) => el.className),
      ])
      if (extra[0] || extra.length > 1) console.log('overflow', name, w, extra.slice(0, 5))
    }
  }
} finally {
  await browser.close()
}
