import { manage } from '@/lib/api'
import { prisma } from '@/lib/prisma'

export function GET(request: Request) {
  return manage(request, '', async () => {
    const day = 86400000, offset = 8 * 3600000
    const today = new Date(Math.floor((Date.now() + offset) / day) * day - offset)
    const from = new Date(today.getTime() - 6 * day)
    const [stats, online, totalViews, productCount, newsCount, inquiryCount, unread, assets, recentInquiries, recentProducts] = await Promise.all([
      prisma.$queryRaw<{ date: string; count: number }[]>`
        SELECT to_char("createdAt" + interval '8 hours', 'YYYY-MM-DD') AS date, COUNT(*)::int AS count
        FROM "PageView" WHERE "createdAt" >= ${from} GROUP BY 1 ORDER BY 1`,
      prisma.$queryRaw<{ count: number }[]>`SELECT COUNT(DISTINCT ip)::int AS count FROM "PageView" WHERE "createdAt" >= ${new Date(Date.now() - 300000)}`,
      prisma.pageView.count(), prisma.product.count({ where: { status: 'active' } }),
      prisma.news.count({ where: { status: 'published', date: { lte: new Date() } } }),
      prisma.inquiry.count(), prisma.inquiry.count({ where: { status: 'unread' } }), prisma.mediaAsset.count(),
      prisma.inquiry.findMany({ orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, name: true, company: true, status: true, createdAt: true } }),
      prisma.product.findMany({ orderBy: [{ updatedAt: 'desc' }, { order: 'asc' }], take: 4, select: { id: true, name: true, image: true, status: true } }),
    ])
    const dailyStats = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(from.getTime() + offset + i * day).toISOString().slice(0, 10)
      return { date, count: stats.find(row => row.date === date)?.count || 0 }
    })
    return { todayViews: dailyStats[6].count, onlineUsers: online[0].count, totalViews, productCount, newsCount, inquiryCount, unread, assets, dailyStats, recentInquiries, recentProducts }
  })
}
