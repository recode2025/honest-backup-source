import { prisma } from "@/lib/prisma"
import { cookies } from "next/headers"
import { readManager } from "@/lib/session"
import { logOperation } from "@/lib/audit"
import { confirmAdmin } from "@/lib/confirm-admin"
import { requestFailure } from "@/lib/request-policy"

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get("admin_token")?.value
    if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 })
    const user = await readManager(token)
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 })
    const { searchParams } = new URL(request.url)
    const page = Math.min(1000000, Math.max(1, parseInt(searchParams.get("current") || "1", 10) || 1))
    const take = Math.min(100, Math.max(1, parseInt(searchParams.get("pageSize") || "20", 10) || 20))
    const [data, total] = await Promise.all([
      prisma.operationLog.findMany({ orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
      prisma.operationLog.count(),
    ])
    return Response.json({ data, total, success: true })
  } catch (error) {
    return requestFailure(error)
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await confirmAdmin(request, "清空日志")
    await prisma.operationLog.deleteMany({})
    await logOperation({
      action: "清空操作日志", status: 200, operator: admin.username, method: "DELETE", path: "/api/logs",
    })
    return Response.json({ success: true })
  } catch (error) {
    return requestFailure(error)
  }
}
