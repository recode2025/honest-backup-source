import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim()
  if (!secret) return NextResponse.json({ error: "Cleanup not configured" }, { status: 503 })
  const auth = Buffer.from(request.headers.get("authorization") || "")
  const expected = Buffer.from("Bearer " + secret)
  if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  try {
    const before = new Date(Date.now() - 30 * 86_400_000)
    const { count } = await prisma.pageView.deleteMany({ where: { createdAt: { lt: before } } })
    return NextResponse.json({ success: true, deletedCount: count }, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json({ success: false, error: "Cleanup failed" }, { status: 500 })
  }
}
