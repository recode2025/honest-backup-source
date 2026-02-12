
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

    // 1. Online Users (Distinct IPs in last 5 minutes)
    // Prisma doesn't support distinct count easily with count(), so we group by IP
    const pageView = (
      prisma as unknown as {
        pageView: {
          groupBy: (args: unknown) => Promise<{ ip: string | null }[]>;
          count: (args?: unknown) => Promise<number>;
        };
      }
    ).pageView;
    const activeVisitors = await pageView.groupBy({
      by: ['ip'],
      where: {
        createdAt: {
          gte: fiveMinutesAgo,
        },
      },
    });
    const onlineUsers = activeVisitors.length;

    // 2. Today's Views
    const todayViews = await pageView.count({
      where: {
        createdAt: {
          gte: startOfDay,
        },
      },
    });

    // 3. Total Views
    const totalViews = await pageView.count();

    // 4. Content Stats
    const productCount = await prisma.product.count();
    const newsCount = await prisma.news.count();
    const inquiryCount = await prisma.inquiry.count({ where: { status: 'unread' } });

    // 5. Chart Data (Last 7 days)
    // We'll aggregate by day. This might be heavy for a large DB, but fine for now.
    // For better performance, we should have a daily summary table.
    // Using raw query for date truncation is cleaner but Prisma specific:
    
    // Simpler approach: Fetch last 7 days counts
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const dailyStats = await prisma.$queryRaw<{ date: Date; count: number }[]>`
      SELECT DATE( "createdAt" ) as date, COUNT(*)::int as count
      FROM "PageView"
      WHERE "createdAt" >= ${sevenDaysAgo}
      GROUP BY DATE( "createdAt" )
      ORDER BY date ASC
    `;

    // 6. Recent Inquiries
    const recentInquiries = await prisma.inquiry.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      onlineUsers,
      todayViews,
      totalViews,
      productCount,
      newsCount,
      inquiryCount,
      dailyStats,
      recentInquiries,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
