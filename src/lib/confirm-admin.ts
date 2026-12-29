import { cookies } from "next/headers"
import bcrypt from "bcryptjs"
import { readManager } from "./session"
import { prisma } from "./prisma"
import { logOperation } from "./audit"
import { rateLimit } from "./rate-limit"
import { readJsonObject, RequestError } from "./request-policy"

const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 500 })

export async function confirmAdmin(request: Request, action: string) {
  const token = (await cookies()).get("admin_token")?.value
  if (!token) throw new RequestError(401, "请先登录")
  const manager = await readManager(token)
  if (manager?.role !== "admin") throw new RequestError(403, "需要管理员权限")
  if (!limiter.check(5, String(manager.id))) throw new RequestError(429, "尝试次数过多，请稍后重试")
  const { password } = await readJsonObject(request)
  if (!password || typeof password !== "string" || bcrypt.truncates(password)) throw new RequestError(400, "请输入密码")
  const user = await prisma.user.findUnique({
    where: { id: manager.id, role: "ADMIN", updatedAt: new Date(manager.version) }, select: { password: true },
  })
  if (!user || !await bcrypt.compare(password, user.password)) {
    await logOperation({
      action: action + "失败", operator: manager.username, status: 403,
      method: request.method, path: new URL(request.url).pathname, details: { reason: "Invalid password" },
    })
    throw new RequestError(403, "密码错误")
  }
  return manager
}
