type Settings = Record<string, string | undefined>

export const mailKeys = [
  "email", "contactEmail", "smtp_enabled", "smtp_host", "smtp_port", "smtp_user", "smtp_pass", "smtp_from", "smtp_to",
]

// A single bare address. No display names, recipient lists or header syntax.
export function isMailbox(address: string) {
  if (!address || address.length > 254 || /[\p{Cc}\s]/u.test(address)) return false
  const [local, domain, extra] = address.split("@")
  return extra === undefined && !!local && local.length <= 64 && !local.startsWith(".") && !local.endsWith(".") &&
    !local.includes("..") && /^[a-z0-9_+.!#$%&'*=/^?`{|}~-]+$/i.test(local) &&
    !!domain && domain.includes(".") && isMailHost(domain)
}

export function isMailHost(host: string) {
  return host.length <= 253 && host.split(".").every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))
}

export function resolveMailSettings(saved: Settings, env: Settings) {
  // Server credentials belong together. Never mix a saved host with the
  // deployment's password, even when environment configuration is incomplete.
  const external = !!env.SMTP_HOST?.trim()
  const host = (external ? env.SMTP_HOST : saved.smtp_host)?.trim() || ""
  const portField = (external ? env.SMTP_PORT : saved.smtp_port)?.trim() || "465"
  const port = Number(portField)
  const user = (external ? env.SMTP_USER : saved.smtp_user)?.trim() || ""
  const pass = (external ? env.SMTP_PASS : saved.smtp_pass) || ""
  const from = (external ? env.SMTP_FROM : saved.smtp_from)?.trim() || user
  const override = env.CONTACT_RECEIVER_EMAIL?.trim() || env.SMTP_TO?.trim()
  const recipient = override || saved.smtp_to?.trim() || saved.email?.trim() || saved.contactEmail?.trim() || ""
  const source = override ? "environment" : saved.smtp_to?.trim() ? "inquiry" : recipient ? "contact" : "none"
  const secure = external && env.SMTP_SECURE ? env.SMTP_SECURE === "true" : port === 465
  const enabled = saved.smtp_enabled !== "off"
  const missing: string[] = []
  if (!isMailbox(recipient)) missing.push("收件邮箱")
  if (!isMailHost(host)) missing.push("SMTP 服务器")
  if (!/^\d{1,5}$/.test(portField) || port < 1 || port > 65535) missing.push("端口")
  if (!isMailbox(from)) missing.push("发件邮箱")
  if (user && !pass) missing.push("授权码或密码")
  if (pass && !user) missing.push("登录账号")
  return {
    host, port, user, pass, from, secure,
    status: { enabled, ready: enabled && !missing.length, recipient, source, external, missing },
  }
}

export type MailSettings = ReturnType<typeof resolveMailSettings>
export type MailStatus = MailSettings["status"] & {
  last: { accepted: boolean; at: string } | null
}
