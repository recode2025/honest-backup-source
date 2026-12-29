import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createCaptchaToken, matchesCaptcha, issueAttachment, readAttachments, signToken, verifyManager } from '../src/lib/auth.ts'
import { allowedOrigin, clientAddress, limitedBody, readJsonObject, sessionCookie } from '../src/lib/request-policy.ts'
import { contactFields, escapeHtml, isValidWebhookUrl } from '../src/lib/security.ts'
import { getPasswordError, validRole } from '../src/lib/password-policy.ts'
import { httpsOrigin, imageTransform, isImageUrl, publicImageKey } from '../src/lib/media-policy.ts'
import { dumpEnvironment } from '../src/lib/pg-export.ts'
import { managerAttachment } from '../src/lib/attachment-paths.ts'

test('legacy drawing URLs are converted to authenticated download paths', () => {
  const name = '1700000000000_7nd3k5.png'
  assert.equal(managerAttachment('/uploads/' + name), '/api/inquiry-files/legacy-local/' + name)
  for (const origin of ['/api/oss/proxy', 'https://bucket.example.org']) {
    assert.equal(managerAttachment(origin + '/public/inquiries/' + name), '/api/inquiry-files/legacy-oss/' + name)
  }
  assert.equal(managerAttachment('https://other.example/file'), null)
  assert.equal(managerAttachment('/uploads/subdir/' + name), null)
  assert.equal(managerAttachment(undefined), null)
})

process.env.JWT_SECRET = randomBytes(32).toString('hex')

test('production sessions fail closed when the signing key is missing', () => {
  const previous = { ...process.env }
  try {
    process.env.NODE_ENV = 'production'
    delete process.env.JWT_SECRET
    delete process.env.SECURE_COOKIES
    assert.throws(() => signToken({ role: 'admin' }), /JWT_SECRET/)
    assert.deepEqual(sessionCookie(3600), {
      secure: true, httpOnly: true, sameSite: 'lax', path: '/', maxAge: 3600,
    })
    process.env.JWT_SECRET = 'short'
    assert.throws(() => signToken({ role: 'admin' }), /JWT_SECRET/)
  } finally {
    for (const key of ['JWT_SECRET', 'NODE_ENV', 'SECURE_COOKIES']) {
      if (previous[key] === undefined) delete process.env[key]
      else process.env[key] = previous[key]
    }
  }
})

test('a captcha accepts a single answer, even when submitted concurrently', async () => {
  const code = await createCaptchaToken('Go42')
  const results = await Promise.all([matchesCaptcha(code, 'go42'), matchesCaptcha(code, 'Go42')])
  assert.equal(results.filter(Boolean).length, 1)
  const wrong = await createCaptchaToken('Abc2')
  assert.equal(await matchesCaptcha(wrong, 'other'), false)
  assert.equal(await matchesCaptcha(wrong, 'abc2'), false)
})

test('attachment receipts are scoped to private files, and distinct from sessions', async () => {
  const file = { url: '/api/inquiry-files/local/1700000000000_' + 'a'.repeat(32) + '.stl', name: '齿轮.stl', type: 'application/octet-stream' }
  const receipt = await issueAttachment(file)
  const session = await signToken({ role: 'admin' })
  assert.deepEqual(await readAttachments([receipt]), [file])
  assert.deepEqual(await readAttachments(undefined), [])
  assert.equal(await readAttachments([receipt, receipt]), null)
  assert.equal(await readAttachments([file.url]), null)
  assert.equal(await readAttachments(Array(11).fill(receipt)), null)
  assert.equal(await readAttachments([session]), null)
  assert.equal(await readAttachments([await issueAttachment({ ...file, url: 'https://example.org/file' })]), null)
  assert.equal(await verifyManager(receipt), null)
  assert.equal(await verifyManager(await signToken({ role: 'visitor' })), null)
})

test('browser origins and the final proxy hop determine request eligibility', () => {
  const saved = process.env.APP_ORIGIN
  try {
    process.env.APP_ORIGIN = 'https://site.example'
    assert.equal(allowedOrigin(new Headers({ origin: 'https://site.example', host: 'app:3000' })), true)
    assert.equal(allowedOrigin(new Headers({ origin: 'https://other.example' })), false)
    assert.equal(allowedOrigin(new Headers({ origin: 'null' })), false)
    assert.equal(allowedOrigin(new Headers({ 'sec-fetch-site': 'cross-site' })), false)
    delete process.env.APP_ORIGIN
    assert.equal(allowedOrigin(new Headers({ origin: 'https://site.example', host: 'site.example' })), true)
    assert.equal(allowedOrigin(new Headers({ origin: 'https://other.example', host: 'site.example' })), false)
    assert.equal(clientAddress(new Headers({ 'x-forwarded-for': '192.0.2.2, 198.51.100.6' })), '198.51.100.6')
    assert.equal(clientAddress(new Headers({ 'x-real-ip': 'unverified' })), 'unknown')
  } finally {
    if (saved === undefined) delete process.env.APP_ORIGIN
    else process.env.APP_ORIGIN = saved
  }
})

test('body limits apply with or without Content-Length, in bytes', async () => {
  const post = (body, headers) => new Request('http://localhost', { method: 'POST', body, headers })
  assert.throws(() => limitedBody(post('ok', { 'content-length': '200' }), 40), { status: 413 })
  await assert.rejects(limitedBody(post('中文'), 5).text(), { status: 413 })
  await assert.rejects(readJsonObject(post('[]')), { status: 400 })
  await assert.rejects(readJsonObject(post('{')), { status: 400 })
  assert.deepEqual(await readJsonObject(post('{"valid":true}')), { valid: true })
})

test('contact data supports WeChat-only inquiries and bounds mail fields', () => {
  const valid = { name: ' 张 ', wechat: 'abc', message: '需要报价' }
  assert.equal(contactFields(valid)?.name, '张')
  assert.equal(contactFields({ ...valid, wechat: '' }), null)
  assert.equal(contactFields({ ...valid, name: 'A\nB' }), null)
  assert.equal(contactFields({ ...valid, email: 'invalid' }), null)
  assert.equal(contactFields({ ...valid, message: 'a'.repeat(10001) }), null)
  assert.equal(escapeHtml('"<&>\''), '&quot;&lt;&amp;&gt;&#039;')
  assert.equal(isValidWebhookUrl('http://example.com'), false)
  assert.equal(isValidWebhookUrl('https://user@example.com/path'), false)
  assert.equal(isValidWebhookUrl('https://example.com/path'), true)
})

test('password and role rules cover unicode and bcrypt byte limits', () => {
  assert.equal(getPasswordError('Test!123456'), '')
  assert.ok(getPasswordError('Aa1!' + '中'.repeat(23)))
  assert.ok(getPasswordError('nouppercase1!'))
  assert.equal(validRole('EDITOR'), true)
  assert.equal(validRole('ADMIN'), true)
  assert.equal(validRole('other'), false)
})

test('public image keys and bounded transforms cannot select private files', () => {
  assert.ok(publicImageKey('uploads/photo.jpg-webp'))
  assert.ok(publicImageKey('images/2026/12/gear-1.png'))
  assert.equal(publicImageKey('private/inquiries/example.png'), false)
  assert.equal(publicImageKey('public/inquiries/example.jpg'), false)
  assert.equal(publicImageKey('uploads/file.stl'), false)
  assert.equal(publicImageKey('uploads/image.svg'), false)
  assert.equal(isImageUrl('/api/inquiry-files/local/file.png'), false)
  assert.ok(isImageUrl('/images/gear.webp'))
  assert.equal(isImageUrl('//example.org/image'), false)
  assert.ok(imageTransform('image/format,webp/resize,m_fill,w_112,h_112/quality,q_80'))
  assert.ok(imageTransform('image/format,png/resize,h_240/quality,q_100'))
  assert.equal(imageTransform('image/format,webp/resize,w_9999'), false)
  assert.equal(imageTransform('image/format,png/quality,q_101'), false)
  assert.equal(httpsOrigin('https://example.org/path'), null)
  assert.equal(httpsOrigin('https://example.org/'), 'https://example.org')
})

test('pg_dump uses an isolated environment without inline credentials', () => {
  const env = dumpEnvironment('postgresql://demo:sample@localhost:5566/db?schema=public&sslmode=require')
  assert.equal(env.PGUSER, 'demo')
  assert.equal(env.PGDATABASE, 'db')
  assert.equal(env.PGSSLMODE, 'require')
  assert.equal(env.PGPORT, '5566')
  assert.equal(env.PGPASSWORD, undefined)
  assert.equal(env.DATABASE_URL, undefined)
  assert.equal(env.JWT_SECRET, undefined)
})
