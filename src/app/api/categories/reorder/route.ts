import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { logOperation } from "@/lib/audit"
import { readManager } from "@/lib/session"
import { categoryOrder, checkParents, contentInput } from "@/lib/content-policy"
import { requestFailure, RequestError } from "@/lib/request-policy"

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("admin_token")?.value
    const user = token && await readManager(token)
    if (!user) throw new RequestError(401, "Unauthorized")
    if (user.role !== "admin") throw new RequestError(403, "Forbidden")
    const { updates } = await contentInput(request, categoryOrder)
    await prisma.$transaction(async tx => {
      const all = await tx.category.findMany({ select: { id: true, parentId: true } })
      checkParents(all, updates)
      for (const { id, sort, parentId } of updates) {
        await tx.category.update({ where: { id }, data: { order: sort, parentId } })
      }
    }, { isolationLevel: "Serializable" })
    await logOperation({
      action: "更新分类结构", status: 200, details: { count: updates.length },
      operator: user.username, method: "POST", path: "/api/categories/reorder",
    })
    return Response.json({ success: true })
  } catch (error) {
    return requestFailure(error)
  }
}
