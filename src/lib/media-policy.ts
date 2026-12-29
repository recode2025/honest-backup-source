// Website images are the only objects that public routes may serve.
// Inquiry drawings have a separate key space and authenticated download route.
export function publicImageKey(key: string) {
  if (!key || key.length > 512) return false
  return /^(?:uploads|images)\/(?:[0-9]{2,8}\/){0,3}[a-zA-Z0-9_-][a-zA-Z0-9._-]*\.(?:png|jpe?g|gif|webp|avif|bmp)(?:-(?:webp|thumb|small|medium|large))?$/i.test(key)
}

export function imageTransform(command: string) {
  const match = /^image\/format,(?:webp|jpeg|png)(?:\/resize,(?:m_fill,w_(\d{1,4}),h_(\d{1,4})|[wh]_(\d{1,4})))?(?:\/quality,q_(\d{1,3}))?$/.exec(command)
  if (!match) return false
  return match.slice(1).every((size, i) => !size || (Number(size) >= 1 && Number(size) <= (i === 3 ? 100 : 4096)))
}

export function httpsOrigin(input: unknown) {
  if (typeof input !== "string" || input.length > 512) return null
  try {
    const url = new URL(input)
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== "/") return null
    return url.origin
  } catch {
    return null
  }
}

export function isImageUrl(input: unknown) {
  if (typeof input !== "string" || input.length > 2048 || /[\s\\\x00-\x1f\x7f]/.test(input)) return false
  if (input.startsWith("/")) {
    if (input.startsWith("//")) return false
    const url = new URL(input, "https://example.invalid")
    if (url.pathname.startsWith("/api/oss/proxy/")) return publicImageKey(url.pathname.slice("/api/oss/proxy/".length))
    return !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/manager")
  }
  try {
    const url = new URL(input)
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password
  } catch {
    return false
  }
}
