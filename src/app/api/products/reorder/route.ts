import { cookies } from "next/headers"
import { prisma } from "@/lib/prisma"
import { logOperation } from "@/lib/audit"
import { readManager } from "@/lib/session"
import { productOrder, contentInput } from "@/lib/content-policy"
import { requestFailure, RequestError } from "@/lib/request-policy"

export async function POST(request: Request) {
  try {
    const token = (await cookies()).get("admin_token")?.value
    const user = token && await readManager(token)
    if (!user) throw new RequestError(401, "Unauthorized")
    const { updates } = await contentInput(request, productOrder)
    await prisma.$transaction(updates.map(({ id, order }) =>
      prisma.product.update({ where: { id }, data: { order } })
    ))
    await logOperation({
      action: "更新产品排序", status: 200, details: { count: updates.length },
      operator: user.username, method: "POST", path: "/api/products/reorder",
    })
    return Response.json({ success: true })
  } catch (error) {
    return requestFailure(error)
  }
}
