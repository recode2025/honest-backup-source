import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { readManager } from "@/lib/session"
import { logOperation } from "@/lib/audit"
import { siteOrigin } from "@/lib/site-metadata"
import { readJsonObject, RequestError, requestFailure } from "@/lib/request-policy"

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("admin_token")?.value
    const user = token && await readManager(token)
    if (!user || user.role !== "admin") throw new RequestError(401, "Unauthorized")
    const { baiduToken, urls } = await readJsonObject(request, 256 * 1024)
    const secret = baiduToken && baiduToken !== "******" ? baiduToken :
      (await prisma.siteSetting.findUnique({ where: { key: "baidu_push_token" } }))?.value
    if (!secret || typeof secret !== "string" || secret.length > 1024 || typeof urls !== "string") {
      throw new RequestError(400, "请填写推送令牌和链接")
    }
    const origin = await siteOrigin()
    const list = [...new Set(urls.split("\n").map(line => line.trim()).filter(Boolean))]
    if (!list.length || list.length > 500 || list.some(link => {
      if (!URL.canParse(link) || link.length > 2048 || /[\r\n]/.test(link)) return true
      const url = new URL(link)
      return url.origin !== origin || url.username || url.password || !/^\/(en|zh|ja)(\/|$)/.test(url.pathname)
    })) throw new RequestError(400, "请填写当前站点的公开页面地址，每批最多 500 条")
    const endpoint = new URL("https://data.zz.baidu.com/urls")
    endpoint.searchParams.set("site", origin)
    endpoint.searchParams.set("token", secret)
    const response = await fetch(endpoint, {
      method: "POST", headers: { "Content-Type": "text/plain" }, body: list.join("\n"),
      redirect: "error", signal: AbortSignal.timeout(10000), cache: "no-store",
    })
    const data = await response.json()
    const success = response.ok && !data?.error
    await logOperation({
      action: "SEO推送", details: { count: list.length }, status: success ? 200 : 502,
      operator: user.username, method: "POST", path: "/api/seo/push",
    })
    if (!success) throw new RequestError(502, "推送失败，请检查站点地址和令牌")
    return Response.json({ success, result: { success: typeof data.success === "number" ? data.success : undefined } })
  } catch (error) {
    return requestFailure(error)
  }
}
