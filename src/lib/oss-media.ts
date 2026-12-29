import { Readable } from "node:stream"
import OSS from "ali-oss"
import { getOssConfig } from "./oss"
import { publicImageKey, imageTransform, httpsOrigin } from "./media-policy"
import { imageMimes, MAX_UPLOAD } from "./upload-policy"

const allowedMimes = new Set(Object.values(imageMimes))
const failure = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } })

function publicObject(key: string) {
  const style = key.match(/-(webp|small|medium|large|thumb)$/)
  if (style) return { name: key.slice(0, -style[0].length), transform: style[1] === "webp" ? "image/format,webp/quality,q_75" : "style/" + style[1] }
  if (key.endsWith(".webp") && publicImageKey(key.slice(0, -5))) {
    return { name: key.slice(0, -5), transform: "image/format,webp/quality,q_75" }
  }
  return { name: key }
}

export async function servePublicImage(key: string, process: string | null) {
  if (process !== null && !imageTransform(process)) return failure(400)
  if (!key || key.length > 1024 || (!key.startsWith("https://") && !publicImageKey(key))) return failure(404)
  try {
    const config = await getOssConfig({ existingObject: true })
    if (!config) return failure(404)
    if (key.startsWith("https://")) {
      const url = new URL(key)
      const bucket = "https://" + config.bucket + "." + config.region + ".aliyuncs.com"
      if (url.username || url.password || (url.origin !== bucket && url.origin !== httpsOrigin(config.customDomain))) {
        return failure(404)
      }
      key = url.pathname.slice(1)
    }
    if (!publicImageKey(key)) return failure(404)

    const { name, transform } = publicObject(key)
    const client = new OSS(config)
    let result: OSS.GetStreamResult
    try {
      result = await client.getStream(name, { process: transform || process || undefined, timeout: 12000 })
    } catch (error) {
      // Existing banners may refer to a style that was removed from the bucket.
      if (!transform) throw error
      result = await client.getStream(name, { timeout: 12000 })
    }
    const stream: Readable | undefined = result.stream
    if (!stream) return failure(404)
    const headers = result.res.headers as Record<string, string>
    const mime = headers["content-type"]?.split(";")[0]?.toLowerCase()
    const bytes = headers["content-length"] === undefined ? null : Number(headers["content-length"])
    if (!allowedMimes.has(mime) || (bytes !== null && (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_UPLOAD))) {
      stream.destroy()
      return failure(415)
    }
    // Image processing responses may be chunked with no Content-Length.
    let total = 0
    const content = (Readable.toWeb(stream) as ReadableStream<Uint8Array>).pipeThrough(
      new TransformStream<Uint8Array, Uint8Array>({
        transform(chunk, controller) {
          total += chunk.byteLength
          if (total > MAX_UPLOAD) throw new Error("Image too large")
          controller.enqueue(chunk)
        },
      }),
    )
    return new Response(content, {
      headers: {
        "Content-Type": mime, ...(bytes && { "Content-Length": String(bytes) }),
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    })
  } catch {
    return failure(404)
  }
}
