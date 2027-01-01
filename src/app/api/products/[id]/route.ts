import { type ById, manage, idOf, requireValid, run } from '@/lib/api'
import { productData } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function GET(_: Request, context: ById) {
  return run(async () => {
    const data = await prisma.product.findUnique({ where: { id: await idOf(context), status: 'active' } })
    requireValid(data, '产品不存在', 404)
    return { success: true, data }
  })
}

export function PUT(request: Request, context: ById) {
  return manage(request, '更新产品', async () => prisma.product.update({ where: { id: await idOf(context) }, data: await productData(request) }), true)
}

export function DELETE(request: Request, context: ById) {
  return manage(request, '删除产品', async () => {
    await prisma.product.delete({ where: { id: await idOf(context) } })
    return { success: true }
  }, true)
}
