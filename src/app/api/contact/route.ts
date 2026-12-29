import { after, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { matchesCaptcha, readAttachments } from "@/lib/auth"
import { getMailSettings, sendNotification } from "@/lib/email"
import { sendWebhook } from "@/lib/webhook"
import { contactFields } from "@/lib/security"
import { rateLimit } from "@/lib/rate-limit"
import { allowedOrigin, clientAddress, limitedBody, RequestError } from "@/lib/request-policy"

const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 500 })

function reject(error: string, status = 400) {
  return NextResponse.json({ success: false, error }, { status })
}

export async function POST(request: Request) {
  if (!allowedOrigin(request.headers)) return reject("Forbidden", 403)
  if (!process.env.DATABASE_URL) return reject("Read-only preview", 503)
  if (!limiter.check(3, clientAddress(request.headers))) return reject("Too many requests", 429)
  try {
    const body = await limitedBody(request, 96 * 1024).json()
    if (!body || typeof body !== "object" || Array.isArray(body)) return reject("Invalid request")
    const fields = contactFields(body)
    if (!fields) return reject("Invalid contact details")
    // New submissions can only refer to uploads issued by this server. No
    // visitor-supplied path, HTML link or arbitrary external URL is stored.
    const files = await readAttachments(body.attachments)
    if (!files || body.drawingUrl || body.drawingName || body.drawingType) return reject("Invalid attachment")
    if (!await matchesCaptcha(body.captchaToken, body.captchaInput)) return reject("Invalid captcha")

    const data = {
      ...fields, status: "unread",
      drawingUrl: files.length > 1 ? JSON.stringify(files) : files[0]?.url,
      drawingName: files.length > 1 ? files.length + " files" : files[0]?.name,
      drawingType: files.length > 1 ? "mixed" : files[0]?.type,
    }
    const { id } = await prisma.inquiry.create({ data, select: { id: true } })

    // Persist first. Waiting for SMTP must not invite duplicate form submissions.
    after(async () => {
      await Promise.all([
        getMailSettings().then(config => sendNotification(config, { id, ...data }))
          .catch(() => console.error("Inquiry notification unavailable")),
        sendWebhook(data).catch(() => console.error("Inquiry webhook delivery failed")),
      ])
    })
    return NextResponse.json({ success: true, message: "Inquiry received" })
  } catch (error) {
    if (error instanceof RequestError) return reject(error.message, error.status)
    if (error instanceof SyntaxError) return reject("Invalid JSON")
    return reject("Could not save inquiry", 500)
  }
}
