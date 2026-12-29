import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveMailSettings, isMailbox, isMailHost } from '../src/lib/mail-settings.ts'
import { afterLogin, loginPage } from '../src/lib/manager-destination.ts'
import { protectMailPassword, readMailPassword } from '../src/lib/mail-credential.ts'
import { deliverMail } from '../src/lib/mail-transport.ts'

const saved = {
  smtp_host: 'smtp.example.test', smtp_user: 'sales@example.test', smtp_pass: 'test-password',
  smtp_to: 'desk@example.test', email: 'public@example.test',
}

test('blank setup never sends and never uses a translated example contact address', async () => {
  const settings = resolveMailSettings({}, {})
  assert.equal(settings.status.ready, false)
  assert.equal(settings.status.recipient, '')
  assert.equal(settings.status.source, 'none')
  await assert.rejects(deliverMail(settings, { subject: 'test', text: 'test' }), /Invalid email configuration/)
})

test('saved recipient overrides contact address and notification can be paused without forgetting settings', () => {
  const settings = resolveMailSettings(saved, {})
  assert.equal(settings.status.ready, true)
  assert.equal(settings.status.recipient, saved.smtp_to)
  assert.equal(settings.from, saved.smtp_user)
  assert.equal(settings.port, 465)
  assert.equal(settings.secure, true)
  assert.equal(resolveMailSettings({ ...saved, smtp_port: '587' }, {}).secure, false)
  assert.equal(resolveMailSettings({ ...saved, smtp_to: '' }, {}).status.recipient, saved.email)
  assert.equal(resolveMailSettings({ ...saved, smtp_enabled: 'off' }, {}).status.ready, false)
  assert.equal(resolveMailSettings({ ...saved, smtp_pass: '' }, {}).status.ready, false)
  assert.equal(resolveMailSettings({ ...saved, smtp_port: '65536' }, {}).status.ready, false)
  assert.equal(JSON.stringify(settings.status).includes(saved.smtp_pass), false)
  assert.equal(JSON.stringify(settings.status).includes(saved.smtp_user), false)
})

test('environment server and password cannot be mixed with saved credentials', () => {
  const env = { SMTP_HOST: 'other.test', SMTP_USER: 'other@example.test' }
  const incomplete = resolveMailSettings(saved, env)
  assert.equal(incomplete.pass, '')
  assert.equal(incomplete.status.ready, false)
  const configured = resolveMailSettings(saved, { ...env, SMTP_PASS: 'other', CONTACT_RECEIVER_EMAIL: 'other@example.test' })
  assert.equal(configured.status.ready, true)
  assert.equal(configured.status.source, 'environment')
  assert.equal(configured.status.recipient, 'other@example.test')
  assert.equal(resolveMailSettings(saved, { ...env, SMTP_PASS: 'other' }).status.recipient, saved.smtp_to)
  assert.equal(resolveMailSettings(saved, { SMTP_PASS: 'other' }).pass, saved.smtp_pass)
})

test('only one plain email is accepted and control characters cannot enter mail headers', async () => {
  assert.ok(isMailbox('inquiry+cn@example.test'))
  for (const address of ['one@test', 'a@b.test,other@c.test', 'a@b.test\r\n', 'x\nBcc:y@z.test', 'a@b.test@c.test', 'A <a@b.test>', 'a@.test', 'a@b..test', 'a..a@b.test']) {
    assert.equal(isMailbox(address), false)
  }
  for (const host of ['smtp://a', 'a:587', 'abc def', 'a\nb', 'a..b']) assert.equal(isMailHost(host), false)
  const config = resolveMailSettings(saved, {})
  await assert.rejects(deliverMail(config, { subject: 'test\nb', text: 'test' }), /Invalid email configuration/)
  await assert.rejects(deliverMail(config, { subject: 'test', text: 'test', replyTo: 'a@b.test\r\n' }), /Invalid email configuration/)
})

test('mail links return admins to the exact page after sign-in', () => {
  const from = path => {
    const url = new URL(path, 'https://localhost')
    const login = new URL(loginPage(url.pathname, url.searchParams), url)
    return afterLogin('admin', login.searchParams)
  }
  for (const path of ['/manager/inquiries?id=37', '/manager/settings?section=email']) assert.equal(from(path), path)
  assert.equal(from('/manager/inquiries?id=123.45'), '/manager/dashboard')
  assert.equal(afterLogin('editor', new URLSearchParams('inquiry=1')), '/manager/products')
  assert.equal(afterLogin('admin', new URLSearchParams('settings=ignore&inquiry=https://example.test')), '/manager/dashboard')
})

test('SMTP password is stored encrypted and can be cleared or replaced after key rotation', async t => {
  const before = process.env.SMTP_SETTINGS_KEY
  t.after(() => {
    if (before === undefined) delete process.env.SMTP_SETTINGS_KEY
    else process.env.SMTP_SETTINGS_KEY = before
  })
  process.env.SMTP_SETTINGS_KEY = 'preview-key-for-isolated-mail-tests-only'
  const secret = 'test-auth-code-授权码'
  const stored = await protectMailPassword(secret)
  assert.equal(stored.includes(secret), false)
  assert.equal(await readMailPassword(stored), secret)
  assert.equal(await readMailPassword(secret), secret)
  assert.equal(await protectMailPassword(''), '')
  process.env.SMTP_SETTINGS_KEY = 'new-key-for-isolated-mail-tests-only'
  assert.equal(await readMailPassword(stored), null)
  assert.equal(await readMailPassword(await protectMailPassword(secret)), secret)
})
