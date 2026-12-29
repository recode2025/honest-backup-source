import { prisma } from "@/lib/prisma"
import { logOperation } from "@/lib/audit"
import { siteOrigin } from "@/lib/site-metadata"
import { escapeHtml } from "@/lib/security"
import { readMailPassword } from "@/lib/mail-credential"
import { deliverMail } from "@/lib/mail-transport"
import { isMailbox, mailKeys, resolveMailSettings, type MailSettings, type MailStatus } from "@/lib/mail-settings"

type Inquiry = {
  id: number
  name: string
  company?: string | null
  email: string
  wechat?: string | null
  message: string
  drawingName?: string | null
  drawingUrl?: string | null
}

export async function getMailSettings() {
  const rows = await prisma.siteSetting.findMany({
    where: { key: { in: mailKeys } }, select: { key: true, value: true },
  })
  const saved = Object.fromEntries(rows.map(({ key, value }) => [key, value]))
  const password = process.env.SMTP_HOST?.trim() ? "" : await readMailPassword(saved.smtp_pass || "")
  const config = resolveMailSettings({ ...saved, smtp_pass: password ?? "" }, process.env)
  if (password === null) {
    config.status.ready = false
    config.status.missing = ["授权码（请重新填写）"]
  }
  return config
}

const notification = "询盘邮件通知"
const test = "测试询盘邮件"

export async function getMailStatus(inquiryId?: number): Promise<MailStatus> {
  const [{ status }, log] = await Promise.all([
    getMailSettings(),
    prisma.operationLog.findFirst({
      where: inquiryId ? { action: notification, details: { path: ["inquiryId"], equals: inquiryId } } : { action: test },
      select: { status: true, createdAt: true }, orderBy: { createdAt: "desc" },
    }),
  ])
  return { ...status, last: log ? { accepted: log.status === 200, at: log.createdAt.toISOString() } : null }
}

function drawingNames(item: Inquiry) {
  if (item.drawingUrl?.startsWith("[")) {
    try {
      const files: unknown = JSON.parse(item.drawingUrl)
      if (Array.isArray(files)) return files.slice(0, 10).flatMap(file =>
        typeof file?.name === "string" ? [file.name.slice(0, 250)] : [])
    } catch {
      // A malformed legacy attachment list must not suppress the notification.
    }
  }
  return item.drawingName ? [item.drawingName] : []
}

async function inquiryMessage(item: Inquiry) {
  const link = (await siteOrigin()) + "/manager/inquiries?id=" + item.id
  const lines = [
    "姓名：" + item.name, item.company && "公司：" + item.company,
    item.email && "邮箱：" + item.email, item.wechat && "微信：" + item.wechat,
    "留言：" + item.message, ...drawingNames(item).map(name => "附件：" + name),
  ].filter(Boolean).join("\n")
  return {
    subject: "新询盘 #" + item.id + " · " + item.name.replace(/[\r\n]/g, " ").slice(0, 100),
    replyTo: isMailbox(item.email) ? item.email : undefined,
    text: lines + "\n\n登录后台查看询盘与图纸\n" + link,
    html: '<div style="line-height:1.7"><h2>新询盘 #' + item.id + "</h2><p>" +
      escapeHtml(lines).replace(/\n/g, "<br>") + '</p><a href="' + escapeHtml(link) +
      '">登录后台查看询盘与图纸</a></div>',
  }
}

// The only recipients are resolved on the server. Never include customer data,
// SMTP credentials or the provider's raw error in logs or API responses.
export async function sendNotification(config: MailSettings, item?: Inquiry, operator?: string) {
  if (!config.status.ready) return false
  let accepted = false
  try {
    await deliverMail(config, item ? await inquiryMessage(item) : {
      subject: "询盘邮件通知测试",
      text: "这是一封来自网站后台的测试邮件。收到此邮件表示当前邮箱可以接收新询盘通知。",
    })
    accepted = true
  } catch {
    console.error("Mail delivery failed")
  }
  await logOperation({
    action: item ? notification : test, operator, status: accepted ? 200 : 502,
    method: "POST", path: operator ? "/api/manager/mail" : "/api/contact",
    details: item ? { inquiryId: item.id } : undefined,
  })
  return accepted
}
