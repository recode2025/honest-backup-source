export type MultiLangValue = { en: string; zh: string; ja: string; [key: string]: string }

export function getLocalizedContent(content: unknown, locale: string): string {
  let value = content
  // Existing installations can have JSON encoded once or twice.
  for (let i = 0; i < 2 && typeof value === "string" && /^[{"]/.test(value.trim()); i++) {
    try { value = JSON.parse(value) } catch { break }
  }
  if (typeof value === "string") return value
  if (!value || typeof value !== "object" || Array.isArray(value)) return ""
  for (const language of [locale, "en", "zh", "ja"]) {
    const text = (value as Record<string, unknown>)[language]
    if (typeof text === "string" && text.trim()) return text
  }
  return ""
}
