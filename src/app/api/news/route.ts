import { articleFields, contentInput } from '@/lib/content-policy';
import { requestFailure } from '@/lib/request-policy';
import { managerRole, readManager } from '@/lib/session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function GET() {
  try {
    const news = await prisma.news.findMany({
      where: { status: await managerRole() === 'admin' ? undefined : 'published' },
      orderBy: { date: 'desc' },
    });
    return NextResponse.json({
      data: news,
      success: true,
      total: news.length,
    });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch news', success: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await readManager(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const data = await contentInput(request, articleFields);
    const newNews = await prisma.news.create({ data });

    await logOperation({
      action: '发布新闻',
      status: 200,
      details: { id: newNews.id, title: newNews.title },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'POST',
      path: '/api/news'
    });

    return NextResponse.json({
      data: newNews,
      success: true,
    });
  } catch (error) {
    return requestFailure(error);
  }
}
