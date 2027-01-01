import { z } from 'zod'
import { idOf, input, manage, type ById } from '@/lib/api'
import { prisma } from '@/lib/prisma'

export function PUT(request: Request, context: ById) {
  return manage(request, '更新询价状态', async () => {
    const data = await input(request, z.object({ status: z.enum(['unread', 'read', 'replied']) }))
    return prisma.inquiry.update({ where: { id: await idOf(context) }, data })
  })
}

export function DELETE(request: Request, context: ById) {
  return manage(request, '删除询价及附件', async () => {
    await prisma.inquiry.delete({ where: { id: await idOf(context) } })
    return { success: true }
  })
}
