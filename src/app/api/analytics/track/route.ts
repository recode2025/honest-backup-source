
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { path, locale } = await req.json();
    
    // Get IP address
    let ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip');
    if (ip && ip.includes(',')) {
      ip = ip.split(',')[0].trim();
    }
    
    // Fallback for local dev
    if (!ip) {
      ip = '127.0.0.1';
    }

    const userAgent = req.headers.get('user-agent') || '';

    const pageView = (
      prisma as unknown as {
        pageView: {
          create: (args: unknown) => Promise<unknown>;
        };
      }
    ).pageView;
    await pageView.create({
      data: {
        path,
        locale,
        ip,
        userAgent,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Track error:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
