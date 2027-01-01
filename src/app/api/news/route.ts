import { manage, manager, run } from '@/lib/api'
import { newsData } from '@/lib/content'
import { prisma } from '@/lib/prisma'

export function GET(request: Request) {
  return run(async () => {
    const admin = new URL(request.url).searchParams.get('manage') === '1'
    if (admin) await manager()
    const data = await prisma.news.findMany({ where: admin ? {} : { status: 'published', date: { lte: new Date() } }, orderBy: { date: 'desc' } })
    return { data, total: data.length, success: true }
  })
}
export function POST(request: Request) {
  return manage(request, '新增企业动态', async () => prisma.news.create({ data: await newsData(request) }))
}
