import { prisma } from "@/lib/prisma"
import { allowedOrigin, clientAddress, readJsonObject, RequestError, requestFailure } from "@/lib/request-policy"
import { rateLimit } from "@/lib/rate-limit"

const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 2000 })

export async function POST(request: Request) {
  try {
    if (!allowedOrigin(request.headers)) throw new RequestError(403, "Forbidden")
    if (!process.env.DATABASE_URL) return Response.json({ success: false })
    const ip = clientAddress(request.headers)
    if (!limiter.check(120, ip)) throw new RequestError(429, "Too many requests")
    const { path, locale } = await readJsonObject(request, 4096)
    if (typeof locale !== "string" || !["zh", "en", "ja"].includes(locale) ||
        typeof path !== "string" || path.length > 512 || path.split("/")[1] !== locale ||
        !/^\/(?:zh|en|ja)(?:\/(?:about|contact|news(?:\/\d+)?|products(?:\/\d+)?)?)?\/?$/.test(path)) {
      throw new RequestError(400, "Invalid page")
    }
    await prisma.pageView.create({
      data: { path, locale, ip, userAgent: request.headers.get("user-agent")?.slice(0, 512) },
    })
    return Response.json({ success: true })
  } catch (error) {
    return requestFailure(error)
  }
}
