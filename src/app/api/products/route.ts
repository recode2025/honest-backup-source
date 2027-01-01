import { manage, run, manager, requireValid } from '@/lib/api'
import { productData } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function GET(request: Request) {
  return run(async () => {
    const params = new URL(request.url).searchParams
    const admin = params.get('manage') === '1'
    if (admin) await manager(true)
    const key = params.get('categoryId')
    const group = key && key !== 'all' ? Number(key) : undefined
    requireValid(group === undefined || (Number.isSafeInteger(group) && group > 0 && group <= 2147483647), '分类无效')
    const data = await prisma.product.findMany({
      where: { status: admin ? undefined : 'active', OR: group ? [{ categoryId: group }, { categoryRel: { parentId: group } }] : undefined },
      orderBy: [{ order: 'asc' }, { id: 'asc' }], include: { categoryRel: { select: { id: true, name: true, slug: true } } },
    })
    return { data, success: true, total: data.length }
  })
}

export function POST(request: Request) {
  return manage(request, '新增产品', async () => prisma.product.create({ data: await productData(request) }), true)
}
