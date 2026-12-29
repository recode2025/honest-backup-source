import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { imageKeys } from "@/lib/config"
import { getOssConfig, buildDirectOssUrl } from "@/lib/oss"
import { publicImageKey, httpsOrigin } from "@/lib/media-policy"
import { readManager } from "@/lib/session"
import { logOperation } from "@/lib/audit"
import { readJsonObject, RequestError, requestFailure } from "@/lib/request-policy"

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("admin_token")?.value
    if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 })
    const user = await readManager(token)
    if (user?.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 })
    const { dryRun = true, customDomain = "" } = await readJsonObject(request)
    if (typeof dryRun !== "boolean" || typeof customDomain !== "string") throw new RequestError(400, "请求格式无效")
    const config = await getOssConfig()
    const domain = httpsOrigin(customDomain || (config && buildDirectOssUrl(config, "")))
    if (!domain) throw new RequestError(400, "请先配置 OSS 或有效的 HTTPS 域名")

    const prefix = "/api/oss/proxy/"
    const entries = await prisma.siteSetting.findMany({
      where: { key: { in: imageKeys }, value: { startsWith: prefix } },
    })
    const updates = entries.filter(({ value }) => publicImageKey(value.slice(prefix.length)))
    if (!dryRun && updates.length) {
      await prisma.$transaction(updates.map(({ key, value }) => prisma.siteSetting.update({
        where: { key, value }, data: { value: domain + "/" + value.slice(prefix.length) },
      })))
      await logOperation({
        action: "批量转换图片地址", status: 200, operator: user.username,
        details: { updatesCount: updates.length }, method: "POST", path: "/api/manager/convert-urls",
      })
    }
    return Response.json({ success: true, dryRun, updatesFound: updates.length })
  } catch (error) {
    return requestFailure(error)
  }
}
