import { input, manage } from '@/lib/api'
import { reorder } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function POST(request: Request) {
  return manage(request, '调整产品顺序', async () => {
    const { updates } = await input(request, reorder)
    await prisma.$transaction(updates.map(({ id, order }) => prisma.product.update({ where: { id }, data: { order }, select: { id: true } })))
    return { success: true }
  }, true)
}
