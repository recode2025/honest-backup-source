import { httpsOrigin, isImageUrl } from "@/lib/media-policy"

const proxy = "/api/oss/proxy/"
export const isOssImage = (url?: string | null) => Boolean(url?.startsWith(proxy))

export interface ImageSize {
  width?: number
  height?: number
  quality?: number
  format?: "webp" | "jpeg" | "png"
}

export function getOptimizedOssUrl(
  url?: string | null, size?: ImageSize, useDirectAccess = true, customDomain?: string
) {
  if (!url || !isImageUrl(url)) return ""
  const domain = httpsOrigin(customDomain)
  let media = url
  if (isOssImage(url)) {
    // A stored proxy path carries no bucket information. Keep it on this
    // site unless the operator has explicitly set the public CDN origin.
    if (useDirectAccess && domain) media = domain + "/" + url.slice(proxy.length)
  } else {
    if (url.startsWith("/")) return url
    const parsed = new URL(url)
    const isBucket = /\.oss-[\w-]+\.aliyuncs\.com$/i.test(parsed.hostname)
    if (!isBucket && parsed.origin !== domain) return url
    if (!useDirectAccess) {
      media = proxy + parsed.pathname.slice(1)
      if (!isImageUrl(media)) return url
    } else if (domain) {
      media = domain + parsed.pathname + parsed.search
    }
  }
  if (media.includes("?") || media.includes("#") || /-(thumb|small|medium|large|webp)$/.test(media)) return media
  if (!size) return media
  const { width, height, quality = 75, format = "webp" } = size
  let command = "image/format," + format
  if (width && height) command += "/resize,m_fill,w_" + width + ",h_" + height
  else if (width) command += "/resize,w_" + width
  else if (height) command += "/resize,h_" + height
  command += "/quality,q_" + quality
  return media + "?x-oss-process=" + encodeURIComponent(command)
}

export function getResponsiveImageUrls(url: string, sizes: number[]) {
  return sizes.map(size => ({ url: getOptimizedOssUrl(url, { width: size }), size }))
}
