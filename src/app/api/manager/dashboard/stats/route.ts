import { managerRole } from "@/lib/session"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    if (await managerRole() !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 })
    const now = new Date()
    const startOfDay = new Date(now)
    startOfDay.setUTCHours(0, 0, 0, 0)
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60_000)
    const firstDay = new Date(startOfDay.getTime() - 6 * 86_400_000)

    // Aggregate visits in PostgreSQL. The dashboard never needs raw visitor IPs
    // or drawing URLs, even on authenticated requests.
    // Prisma stores UTC DateTime in timestamp without time zone columns. Make
    // the conversion of bound dates independent of the database session zone.
    const [views] = await prisma.$queryRaw<{ online: number; today: number; total: number }[]>`
      SELECT (COUNT(DISTINCT ip) FILTER (WHERE "createdAt" >= (${fiveMinutesAgo}::timestamptz AT TIME ZONE 'UTC')))::int AS online,
             (COUNT(*) FILTER (WHERE "createdAt" >= (${startOfDay}::timestamptz AT TIME ZONE 'UTC')))::int AS today,
             COUNT(*)::int AS total
      FROM "PageView"
    `
    const dailyStats = await prisma.$queryRaw<{ date: Date; count: number }[]>`
      SELECT DATE("createdAt") AS date, COUNT(*)::int AS count
      FROM "PageView" WHERE "createdAt" >= (${firstDay}::timestamptz AT TIME ZONE 'UTC')
      GROUP BY DATE("createdAt") ORDER BY date ASC
    `
    const [productCount, newsCount, inquiryCount, recentInquiries] = await Promise.all([
      prisma.product.count(), prisma.news.count(), prisma.inquiry.count({ where: { status: "unread" } }),
      prisma.inquiry.findMany({
        take: 5, orderBy: { createdAt: "desc" },
        select: {
          id: true, name: true, company: true, email: true, wechat: true, status: true, message: true, createdAt: true,
        },
      }),
    ])
    return Response.json({
      onlineUsers: views.online, todayViews: views.today, totalViews: views.total,
      productCount, newsCount, inquiryCount, dailyStats, recentInquiries,
    })
  } catch {
    return Response.json({ error: "Failed to fetch stats" }, { status: 500 })
  }
}
