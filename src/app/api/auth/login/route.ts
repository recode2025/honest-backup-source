import { NextRequest, NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { matchesCaptcha, signToken } from "@/lib/auth"
import { logOperation } from "@/lib/audit"
import { getPasswordError } from "@/lib/password-policy"
import { prisma } from "@/lib/prisma"
import { rateLimit } from "@/lib/rate-limit"
import { allowedOrigin, clientAddress, readJsonObject, RequestError, sessionCookie } from "@/lib/request-policy"

const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 500 })
const adminName = process.env.ADMIN_USERNAME || "admin"

function reject(message: string, status: number) {
  return NextResponse.json({ success: false, message }, { status })
}

export async function POST(request: NextRequest) {
  if (!allowedOrigin(request.headers)) return reject("请求来源无效", 403)
  if (!limiter.check(5, clientAddress(request.headers))) {
    return reject("登录尝试次数过多，请 1 分钟后再试", 429)
  }
  try {
    const { username, password, captchaInput, captchaToken, rememberMe } = await readJsonObject(request)
    if (typeof username !== "string" || !username.trim() || username.length > 80 ||
        typeof password !== "string" || !password || bcrypt.truncates(password)) {
      return reject("用户名或密码错误", 400)
    }
    const audit = { operator: username, method: "POST", path: "/api/auth/login" }
    if (!await matchesCaptcha(captchaToken, captchaInput)) {
      await logOperation({ ...audit, action: "管理员登录失败", status: 400, details: { reason: "Invalid captcha" } })
      return reject("验证码错误", 400)
    }

    let user = await prisma.user.findUnique({ where: { username } })
    if (!user && username === adminName && await prisma.user.count() === 0) {
      const initial = process.env.ADMIN_PASSWORD
      if (!initial || getPasswordError(initial)) return reject("请在服务器配置符合密码要求的初始管理员密码。", 503)
      user = await prisma.user.upsert({
        where: { username }, update: {},
        create: { username, password: await bcrypt.hash(initial, 12), role: "ADMIN" },
      })
    }
    if (!user || !await bcrypt.compare(password, user.password)) {
      await logOperation({ ...audit, action: "管理员登录失败", status: 401, details: { reason: "Invalid credentials" } })
      return reject("用户名或密码错误", 401)
    }

    const role = user.role.toLowerCase()
    const remembered = rememberMe === true
    const token = await signToken({ username, role, id: user.id, version: user.updatedAt.getTime() }, remembered ? "7d" : "24h")
    const response = NextResponse.json({ success: true, role })
    response.cookies.set("admin_token", token, sessionCookie((remembered ? 7 : 1) * 86400))
    await logOperation({ ...audit, action: "管理员登录", status: 200, details: { role } })
    return response
  } catch (error) {
    if (error instanceof RequestError) return reject(error.message, error.status)
    return reject("暂时无法登录，请检查服务配置", 500)
  }
}
