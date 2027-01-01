import { type ById, manage, idOf, requireValid } from '@/lib/api'
import { categoryData } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function PUT(request: Request, context: ById) {
  return manage(request, '更新分类', async () => {
    const id = await idOf(context)
    const data = await categoryData(request, id)
    const [row] = await prisma.$transaction([
      prisma.category.update({ where: { id }, data }),
      prisma.product.updateMany({ where: { categoryId: id, category: { not: data.slug } }, data: { category: data.slug } }),
    ])
    return row
  })
}

export function DELETE(request: Request, context: ById) {
  return manage(request, '删除分类', async () => {
    const result = await prisma.category.deleteMany({ where: { id: await idOf(context), products: { none: {} }, children: { none: {} } } })
    requireValid(result.count, '请先移出该分类的产品和子分类', 409)
    return { success: true }
  })
}
