import { type ById, idOf, requireValid, manage, run } from '@/lib/api'
import { newsData } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function GET(_: Request, context: ById) {
  return run(async () => {
    const data = await prisma.news.findFirst({ where: { id: await idOf(context), status: 'published', date: { lte: new Date() } } })
    requireValid(data, '内容不存在', 404)
    return { data, success: true }
  })
}
export function PUT(request: Request, context: ById) {
  return manage(request, '编辑企业动态', async () => prisma.news.update({ where: { id: await idOf(context) }, data: await newsData(request) }))
}
export function DELETE(request: Request, context: ById) {
  return manage(request, '删除企业动态', async () => {
    await prisma.news.delete({ where: { id: await idOf(context) } })
    return { success: true }
  })
}
