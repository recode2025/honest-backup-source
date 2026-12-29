import { cookies } from "next/headers"
import { getMailSettings, getMailStatus, sendNotification } from "@/lib/email"
import { prisma } from "@/lib/prisma"
import { rateLimit } from "@/lib/rate-limit"
import { readJsonObject, requestFailure, RequestError } from "@/lib/request-policy"
import { readManager } from "@/lib/session"

const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 100 })

async function admin() {
  const token = (await cookies()).get("admin_token")?.value
  if (!token) throw new RequestError(401, "请先登录")
  const user = await readManager(token)
  if (user?.role !== "admin") throw new RequestError(403, "仅管理员可操作邮件通知")
  return user
}

function validId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 2147483647
}

export async function GET(request: Request) {
  try {
    await admin()
    const query = new URL(request.url).searchParams.get("inquiryId")
    const id = query === null ? undefined : Number(query)
    if (id !== undefined && !validId(id)) throw new RequestError(400, "询盘编号无效")
    return Response.json(await getMailStatus(id), { headers: { "Cache-Control": "private, no-store" } })
  } catch (error) {
    return requestFailure(error)
  }
}

export async function POST(request: Request) {
  try {
    const user = await admin()
    const body = await readJsonObject(request, 1024)
    const { action, inquiryId, expectedRecipient } = body
    if (!((action === "test" && inquiryId === undefined) || (action === "resend" && validId(inquiryId))) ||
      Object.keys(body).some(key => !["action", "inquiryId", "expectedRecipient"].includes(key))) {
      throw new RequestError(400, "邮件操作无效")
    }
    const config = await getMailSettings()
    if (!config.status.ready) throw new RequestError(409, "请先在网站设置中完成邮件配置并开启通知。")
    if (expectedRecipient !== config.status.recipient) throw new RequestError(409, "收件邮箱已变化，请刷新后重新确认。")
    if (!limiter.check(3, String(user.id))) throw new RequestError(429, "发送过于频繁，请稍后再试。")

    const item = validId(inquiryId) ? await prisma.inquiry.findUnique({ where: { id: inquiryId } }) : undefined
    if (item === null) throw new RequestError(404, "询盘不存在")
    if (!await sendNotification(config, item, user.username)) {
      throw new RequestError(502, "发送失败，请核对 SMTP 服务器、端口、登录账号和授权码。")
    }
    return Response.json({ success: true })
  } catch (error) {
    return requestFailure(error)
  }
}
