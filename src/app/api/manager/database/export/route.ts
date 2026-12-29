import { confirmAdmin } from "@/lib/confirm-admin"
import { databaseDump } from "@/lib/pg-export"
import { logOperation } from "@/lib/audit"
import { requestFailure, RequestError } from "@/lib/request-policy"

export async function POST(request: Request) {
  try {
    const admin = await confirmAdmin(request, "数据库导出")
    if (!process.env.DATABASE_URL) throw new RequestError(503, "数据库尚未配置")
    const body = await databaseDump(process.env.DATABASE_URL, request.signal)
    await logOperation({
      action: "开始导出数据库", status: 200, details: { format: "sql" }, operator: admin.username,
      method: "POST", path: "/api/manager/database/export",
    })
    const day = new Date().toISOString().slice(0, 10)
    return new Response(body, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": 'attachment; filename="honest_website_backup_' + day + '.sql"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    return requestFailure(error)
  }
}
