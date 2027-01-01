// Run against the local site with its default navigation and a locally installed Chrome.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = new URL('/zh', process.env.BASE_URL || 'http://127.0.0.1:3000')
const browser = await chromium.launch(process.env.CHROME_PATH
  ? { executablePath: process.env.CHROME_PATH }
  : { channel: 'chrome' })

// Sample the actual viewport, including Ant Design portals outside the header.
// A hidden marker on the contact page is intentionally skipped.
async function record(page, scroll) {
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), scroll)
  await page.waitForFunction(y => window.scrollY === y, scroll)
  await page.waitForTimeout(300)
  await page.evaluate(() => {
    const elements = [
      '.nav-brand', '.main-nav a', '.nav-glass', '.nav-contact', '.language-popup',
      '.ant-modal-mask', '.ant-modal', '.ant-drawer-mask', '.ant-drawer-content-wrapper',
    ]
    const heights = new Map()
    const scrolls = new Set()
    const animations = new Set()
    let frame
    function sample() {
      scrolls.add(window.scrollY)
      for (const selector of elements) {
        const node = document.querySelector(selector)
        if (!node?.offsetHeight) continue
        if (!heights.has(selector)) heights.set(selector, new Set())
        heights.get(selector).add(node.getBoundingClientRect().top)
      }
      for (const animation of document.getAnimations()) {
        const target = animation.effect?.target
        if (animation.playState === 'running' && target?.matches(
          '.site-header,.floating-header,.nav-glass,.ant-modal-mask,.ant-drawer-mask,.ant-drawer-content-wrapper,.ant-modal,.language-popup'
        )) animations.add(target.classList[0])
      }
      frame = requestAnimationFrame(sample)
    }
    sample()
    window.finishNavigationSample = () => {
      cancelAnimationFrame(frame)
      return {
        scrolls: [...scrolls],
        animations: [...animations],
        shifts: [...heights].filter(([, ys]) => ys.size > 1).map(([selector]) => selector),
      }
    }
  })
}

async function check(page, expectedScrolls) {
  await page.waitForTimeout(320)
  const result = await page.evaluate(() => window.finishNavigationSample())
  assert.deepEqual(result, { scrolls: expectedScrolls, animations: [], shifts: [] }, page.url())
}

async function exercise(width) {
  const mobile = width < 700
  const page = await browser.newPage({ viewport: { width, height: 855 }, isMobile: mobile, hasTouch: mobile })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/api/analytics/track', route => route.fulfill({ status: 204 }))
  await page.goto(base.href)
  await page.locator('.main-nav[data-ready]').waitFor({ state: 'attached' })

  const controls = [
    ['.nav-tools > .tool-button:first-child', '.search-body input'],
    mobile ? ['.mobile-nav-toggle', '.mobile-nav'] : ['.language-toggle', '.language-popup'],
  ]
  for (const [button, popup] of controls) {
    await record(page, 675)
    await page.locator(button).click()
    await page.locator(popup).waitFor()
    await page.waitForTimeout(300)
    await page.keyboard.press('Escape')
    await page.locator(popup).waitFor({ state: 'hidden' })
    await check(page, [675])
  }

  for (const path of ['/products', '/capabilities', '/contact', '/']) {
    await record(page, 675)
    if (mobile) await page.locator('.mobile-nav-toggle').tap()
    const link = mobile ? '.mobile-nav a' : '.main-nav a'
    const target = !mobile && path === '/contact' ? '.nav-contact' : `${link}[data-link="${path}"]`
    await page.locator(target).click()
    await page.waitForURL(base.href + (path === '/' ? '' : path))
    await check(page, [675, 0])
  }

  // The route is unchanged and the frosted background has not appeared yet.
  await record(page, 1)
  await page.locator('.nav-brand').click()
  await check(page, [1, 0])
  // Enter must not activate the search button again after focus is restored.
  await record(page, 675)
  await page.locator('.nav-tools > .tool-button:first-child').click()
  const input = page.locator('.search-body input')
  await input.fill('法兰')
  await input.press('Enter')
  await page.waitForURL(url => url.pathname === '/zh/products' && url.searchParams.get('q') === '法兰')
  await check(page, [675, 0])
  await page.locator('.search-modal .ant-modal-wrap').waitFor({ state: 'hidden' })
  await page.locator('.nav-brand').click()
  await page.waitForURL(base.href)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`✓ ${width}px navigation and overlays`)
}

try {
  for (const width of [1440, 1120, 390]) await exercise(width)
} finally {
  await browser.close()
}
