export type MultiLangValue = { zh: string; en: string; ja: string; [key: string]: string }

// Settings are persisted as text. Products, news and navigation store JSON natively.
export function getLocalizedContent(content: unknown, locale: string): string {
  if (typeof content === 'string') {
    const raw = content.trim()
    if (!raw.startsWith('{') && !raw.startsWith('"')) return raw
    try { content = JSON.parse(raw) } catch { return raw }
    if (typeof content === 'string') return content.trim()
  }
  if (!content || typeof content !== 'object' || Array.isArray(content)) return ''
  const values = content as Record<string, unknown>
  for (const lang of [locale, 'zh', 'en', 'ja']) {
    const value = values[lang]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}
