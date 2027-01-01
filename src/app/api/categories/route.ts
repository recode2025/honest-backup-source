import { manage, run } from '@/lib/api'
import { categoryData } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function GET() {
  return run(async () => {
    const data = await prisma.category.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }], include: { _count: { select: { products: true, children: true } } },
    })
    return { data, total: data.length, success: true }
  })
}

export function POST(request: Request) {
  return manage(request, '添加分类', async () => prisma.category.create({ data: await categoryData(request) }))
}
