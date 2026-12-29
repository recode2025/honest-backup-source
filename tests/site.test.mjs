import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { rateLimit } from '../src/lib/rate-limit.ts'
import { defaultPages, destinationKey, menuHref } from '../src/lib/navigation.ts'
import { quoteIds, quoteLimit } from '../src/app/[locale]/(site)/products/quote.ts'
import { createCaptchaToken, matchesCaptcha, signToken, verifyManager } from '../src/lib/auth.ts'

test('navigation treats localized paths as one destination, preserving filters and anchors', () => {
  assert.equal(defaultPages.length, 5)
  assert.equal(menuHref('/zh'), '/')
  assert.equal(menuHref('/ja/about#team'), '/about#team')
  assert.equal(destinationKey('/en/products/'), destinationKey('/products'))
  assert.notEqual(destinationKey('/products?categoryId=1'), destinationKey('/products'))
  assert.equal(destinationKey('//external.example'), null)
  assert.equal(destinationKey('tel:123456'), 'tel:123456')
})

test('quote selection retains ordered unique product IDs and enforces the maximum', () => {
  assert.deepEqual(quoteIds('2,1,1,0,3,-4,no,2147483648'), [2, 1, 3])
  assert.deepEqual(quoteIds(null), [])
  const ids = Array.from({ length: quoteLimit + 1 }, (_, i) => i + 1)
  assert.deepEqual(quoteIds(ids.join(',')), ids.slice(0, quoteLimit))
})

test('uploading ten drawings does not use inquiry or login attempts', () => {
  const options = { interval: 60_000, uniqueTokenPerInterval: 500 }
  const uploads = rateLimit(options)
  const inquiries = rateLimit(options)
  const logins = rateLimit(options)
  for (let i = 0; i < 10; i++) assert.ok(uploads.check(10, 'user'))
  assert.equal(uploads.check(10, 'user'), false)
  for (let i = 0; i < 3; i++) assert.ok(inquiries.check(3, 'user'))
  assert.equal(inquiries.check(3, 'user'), false)
  assert.equal(logins.remaining(5, 'user'), 5)
  assert.equal(inquiries.remaining(3, 'other'), 3)
})

test('captcha and manager credentials have separate purposes', async () => {
  process.env.JWT_SECRET = randomBytes(32).toString('hex')
  const challenge = await createCaptchaToken('AbCd')
  const session = await signToken({ role: 'editor' })
  assert.equal(await matchesCaptcha(challenge, ' abcd '), true)
  assert.equal(await matchesCaptcha(challenge, 'wrong'), false)
  assert.equal(await verifyManager(challenge), null)
  assert.equal((await verifyManager(session))?.role, 'editor')
  assert.equal(await matchesCaptcha(session, 'abcd'), false)
})
