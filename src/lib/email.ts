import nodemailer from 'nodemailer'
import { prisma } from './prisma'
import { escapeHtml, isValidWebhookUrl } from './security'
import { logOperation } from './audit'

type Notice = { id: number; name: string; company: string; email: string; wechat: string; product: string; message: string; attachments: number }

async function mail(notice: Notice) {
  const rows = await prisma.siteSetting.findMany({ where: { key: { startsWith: 'smtp_' } } })
  const settings = Object.fromEntries(rows.map(row => [row.key, row.value]))
  const value = (key: string) => settings[key] || process.env[key.toUpperCase()]
  const host = value('smtp_host'), user = value('smtp_user'), pass = value('smtp_pass'), to = value('smtp_to')
  if (!host || !user || !pass || !to) return
  const port = Number(value('smtp_port') || 465)
  const client = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass }, connectionTimeout: 7000, socketTimeout: 10000 })
  const text = [
    '网站收到询价 #' + notice.id, [notice.company, notice.name].filter(Boolean).join(' · '),
    [notice.email, notice.wechat && '微信 ' + notice.wechat].filter(Boolean).join(' · '),
    notice.product, notice.message, notice.attachments && '附有 ' + notice.attachments + ' 份图纸，请登录后台查看。',
  ].filter(Boolean).join('\n\n')
  await client.sendMail({ to, from: value('smtp_from') || user, subject: '网站新询价 #' + notice.id, text, html: '<p>' + escapeHtml(text).replaceAll('\n', '<br>') + '</p>' })
}

async function webhook(data: Notice) {
  const url = process.env.CONTACT_WEBHOOK_URL
  if (!url || !isValidWebhookUrl(url)) return
  const response = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(7000), redirect: 'error',
    body: JSON.stringify({ event: 'new_inquiry', data, timestamp: new Date().toISOString() }),
  })
  if (!response.ok) throw new Error('Webhook failed')
}

export async function notifyInquiry(notice: Notice) {
  const results = await Promise.allSettled([mail(notice), webhook(notice)])
  for (const [i, result] of results.entries()) {
    if (result.status === 'rejected') await logOperation({ action: i ? '询价 Webhook 通知失败' : '询价邮件通知失败', details: { id: notice.id }, status: 502 })
  }
}
