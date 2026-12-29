export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;")
}

// Only the explicitly configured HTTPS endpoint may receive webhook data.
export function isValidWebhookUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && !url.username && !url.password &&
      !url.hash && url.hostname.includes(".") && !url.hostname.endsWith(".local")
  } catch {
    return false
  }
}

export function contactFields(body: Record<string, unknown>) {
  const plain = (s: unknown) => typeof s === "string" ? s.trim() : ""
  const name = plain(body.name) || [plain(body.firstName), plain(body.lastName)].filter(Boolean).join(" ")
  const company = plain(body.company)
  const email = plain(body.email)
  const wechat = plain(body.wechat)
  const message = plain(body.message)
  if (!name || !message || !(email || wechat)) return null
  if (name.length > 100 || company.length > 200 || email.length > 254 || wechat.length > 100 || message.length > 10000) return null
  if ([name, email, company, wechat].some(s => /[\p{Cc}]/u.test(s)) || message.includes("\0")) return null
  if (email && !/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email)) return null
  return { name, email, company, wechat, message }
}
