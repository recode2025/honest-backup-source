import { isIP } from "node:net"

// Host must be preserved by the reverse proxy. Non-browser deployments can
// also set the external origin explicitly when using an internal Host.
export function allowedOrigin(headers: Headers) {
  const source = headers.get("origin")
  const site = headers.get("sec-fetch-site")
  if (site === "cross-site") return false
  if (!source) return site !== "same-site"
  try {
    const origin = new URL(source)
    if (!["http:", "https:"].includes(origin.protocol) || origin.origin !== source) return false
    const expected = process.env.APP_ORIGIN
    if (expected) return origin.origin === new URL(expected).origin
    if (origin.host !== headers.get("host")?.toLowerCase()) return false
    return !secureCookies() || origin.protocol === "https:" || ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
  } catch {
    return false
  }
}

export function secureCookies() {
  return process.env.SECURE_COOKIES === "true" ||
    (process.env.NODE_ENV === "production" && process.env.SECURE_COOKIES !== "false")
}

export function sessionCookie(maxAge: number) {
  return { httpOnly: true, secure: secureCookies(), sameSite: "lax" as const, maxAge, path: "/" }
}

export function clientAddress(headers: Headers) {
  // Trust the final reverse proxy hop, never the leftmost user-supplied value.
  const chain = headers.get("x-forwarded-for")?.split(",")
  const ip = (chain?.at(-1) || headers.get("x-real-ip") || "").trim()
  return isIP(ip) ? ip : "unknown"
}

export function lengthExceeds(headers: Headers, limit: number) {
  const value = headers.get("content-length")
  return value !== null && (!/^\d+$/.test(value) || Number(value) > limit)
}

export class RequestError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function readJsonObject(request: Request, limit = 16_384): Promise<Record<string, unknown>> {
  const value = await limitedBody(request, limit).json().catch(error => {
    throw error instanceof RequestError ? error : new RequestError(400, "请求格式无效")
  })
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new RequestError(400, "请求格式无效")
  return value
}

export function requestFailure(error: unknown) {
  const known = error instanceof RequestError
  return Response.json({ success: false, error: known ? error.message : "处理请求失败" }, { status: known ? error.status : 500 })
}

// Enforce a byte limit even for requests sent without a Content-Length.
export function limitedBody(request: Request, limit: number) {
  if (!request.body) throw new RequestError(400, "请求内容为空")
  if (lengthExceeds(request.headers, limit)) throw new RequestError(413, "请求内容超过大小限制")
  let bytes = 0
  const stream = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength
      if (bytes > limit) throw new RequestError(413, "请求内容超过大小限制")
      controller.enqueue(chunk)
    },
  }))
  return new Response(stream, { headers: { "Content-Type": request.headers.get("content-type") || "" } })
}
