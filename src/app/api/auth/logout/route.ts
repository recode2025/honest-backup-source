import { NextRequest, NextResponse } from "next/server"
import { logOperation } from "@/lib/audit"
import { prisma } from "@/lib/prisma"
import { validateSession } from "@/lib/session"
import { allowedOrigin, sessionCookie } from "@/lib/request-policy"

export async function POST(request: NextRequest) {
  if (!allowedOrigin(request.headers)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const token = request.cookies.get("admin_token")?.value
  const user = token ? await validateSession(token) : null
  if (user) {
    // Invalidate the entire previous account version, including other devices.
    await prisma.user.updateMany({
      where: { id: user.id, updatedAt: new Date(user.version) },
      data: { updatedAt: new Date(Math.max(Date.now(), user.version + 1)) },
    })
    await logOperation({
      action: "管理员退出登录", status: 200, operator: user.username, method: "POST", path: "/api/auth/logout",
    })
  }
  const response = NextResponse.json({ success: true })
  response.cookies.set("admin_token", "", sessionCookie(0))
  return response
}
