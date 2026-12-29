import { managerRole, readManager } from "@/lib/session"
import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { getSiteConfig, getAdminConfig, isSecret, parseSetting } from "@/lib/config"
import { logOperation } from "@/lib/audit"
import { protectMailPassword } from "@/lib/mail-credential"
import { readJsonObject, requestFailure, RequestError } from "@/lib/request-policy"

export async function GET() {
  try {
    return Response.json(await managerRole() === "admin" ? await getAdminConfig() : await getSiteConfig())
  } catch (error) {
    return requestFailure(error)
  }
}

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("admin_token")?.value
    if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 })
    const user = await readManager(token)
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 })

    const body = await readJsonObject(request, 512 * 1024)
    const changes = Object.entries(body).filter(([key, input]) => !(isSecret(key) && input === "******"))
    // A previously saved authorization code must never be sent to a new host.
    if (changes.some(([key]) => key === "smtp_host") && !changes.some(([key]) => key === "smtp_pass")) {
      const saved = await prisma.siteSetting.findUnique({ where: { key: "smtp_host" }, select: { value: true } })
      if (saved?.value !== body.smtp_host) changes.push(["smtp_pass", ""])
    }
    const prepared: { key: string; value: string }[] = []
    for (const [key, input] of changes) {
      let value = parseSetting(key, input)
      if (key === "smtp_pass" && value) {
        try {
          value = await protectMailPassword(value)
        } catch {
          throw new RequestError(503, "无法加密授权码，请检查服务器的 SMTP_SETTINGS_KEY 或 JWT_SECRET。")
        }
      }
      prepared.push({ key, value })
    }
    const operations = prepared.map(({ key, value }) =>
      prisma.siteSetting.upsert({ where: { key }, update: { value }, create: { key, value } })
    )
    if (operations.length) {
      await prisma.$transaction(operations)
      await logOperation({
        action: "更新网站配置", status: 200, operator: user.username,
        details: { updatedKeys: changes.map(([key]) => key) }, method: "POST", path: "/api/config",
      })
    }
    return Response.json(await getAdminConfig())
  } catch (error) {
    return requestFailure(error)
  }
}
