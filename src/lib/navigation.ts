export const defaultPages = ["home", "products", "about", "news", "contact"] as const

// next-intl adds the active locale when rendering an internal link.
export function menuHref(value: string) {
  return value.trim().replace(/^\/(zh|en|ja)(?:\/(?=[^/])|\/?(?=$|[?#]))/, "/")
}

export function destinationKey(value: string) {
  const href = menuHref(value)
  if (href.includes("\\") || [...href].some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return null
  if (/^(?:#|mailto:|tel:).+/i.test(href)) return href
  const local = /^\/(?!\/)/.test(href)
  if (!local && !/^https?:\/\//i.test(href)) return null
  try {
    const url = new URL(href, "https://nav.invalid")
    return (local ? "" : url.origin) + (url.pathname.replace(/\/+$/, "") || "/") + url.search + url.hash
  } catch {
    return null
  }
}
