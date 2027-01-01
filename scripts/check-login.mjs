// Hold back application scripts so that the server-rendered form is measurable.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const url = new URL('/manager/login', process.env.BASE_URL || 'http://127.0.0.1:3000')
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: 'chrome' })

async function exercise(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 600 })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  let scripts
  await page.route('**/*', async route => {
    if (route.request().resourceType() === 'script') await scripts.promise
    await route.continue()
  })
  await page.addInitScript(() => {
    const selectors = [
      '.sign-panel', '.sign-panel h2', '.ant-input-affix-wrapper', '.code-entry',
      '.code-image > svg', '.ant-checkbox-wrapper', '.sign-panel button[type="submit"]',
    ]
    const first = new Map()
    const changes = new Set()
    function sample() {
      if (document.querySelector('.admin-sidebar, .ant-skeleton')) changes.add('workspace')
      for (const selector of selectors) {
        const el = document.querySelector(selector)
        if (!el?.offsetWidth) continue
        const { x, y, width, height } = el.getBoundingClientRect()
        const { backgroundColor, borderRadius } = getComputedStyle(el)
        const state = [x, y, width, height, backgroundColor, borderRadius].join(' ')
        if (!first.has(selector)) first.set(selector, state)
        if (state !== first.get(selector)) changes.add(selector)
      }
      requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
    window.loginChanges = () => [...changes]
  })

  for (const refresh of [false, true]) {
    scripts = Promise.withResolvers()
    try {
      if (refresh) await page.reload({ waitUntil: 'commit' })
      else await page.goto(url.href, { waitUntil: 'commit' })
      const button = page.locator('.sign-panel button[type="submit"]')
      await button.waitFor()
      const firstPaint = await button.evaluate(element => {
        const style = getComputedStyle(element)
        return [style.height, style.backgroundColor, style.getPropertyValue('--ant-color-primary').trim()]
      })
      assert.equal(firstPaint[0], '46px')
      assert.notEqual(firstPaint[1], 'rgba(0, 0, 0, 0)')
      assert.ok(firstPaint[2], 'Ant Design theme is missing from the server HTML')
    } finally {
      scripts.resolve()
    }
    await page.locator('.code-image img').waitFor()
    await page.waitForLoadState('load')
    await page.waitForTimeout(450)
    assert.deepEqual(await page.evaluate(() => window.loginChanges()), [], `${width}px login changed during hydration`)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`✓ ${width}px login first paint and reload`)
}

try {
  await exercise(1440, 900)
  await exercise(390, 844)
  await exercise(320, 640)
} finally {
  await browser.close()
}
