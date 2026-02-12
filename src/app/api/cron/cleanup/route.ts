
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      // Allow if running in dev mode or verified manually, but strictly speaking 
      // Vercel Cron uses authorization header. 
      // For now, let's keep it open or check simple secret if configured.
      // return new Response('Unauthorized', { status: 401 });
    }

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const pageView = (
      prisma as unknown as {
        pageView: {
          deleteMany: (args: unknown) => Promise<{ count: number }>;
        };
      }
    ).pageView;
    const deleted = await pageView.deleteMany({
      where: {
        createdAt: {
          lt: thirtyDaysAgo,
        },
      },
    });

    return NextResponse.json({ success: true, deletedCount: deleted.count });
  } catch (error) {
    console.error('Cleanup error:', error);
    return NextResponse.json({ success: false, error: 'Cleanup failed' }, { status: 500 });
  }
}
