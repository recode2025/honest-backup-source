import { articleFields, contentInput } from '@/lib/content-policy';
import { requestFailure } from '@/lib/request-policy';
import { managerRole, readManager } from '@/lib/session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isSafeInteger(idNum) || idNum <= 0 || idNum > 2147483647) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const newsItem = await prisma.news.findUnique({
      where: { id: idNum, status: await managerRole() === 'admin' ? undefined : 'published' },
    });

    if (!newsItem) {
      return NextResponse.json({ error: 'News not found' }, { status: 404 });
    }
    return NextResponse.json(newsItem);
  } catch {
    return NextResponse.json({ error: 'Failed to fetch news' }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await readManager(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isSafeInteger(idNum) || idNum <= 0 || idNum > 2147483647) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const data = await contentInput(request, articleFields.partial());
    const updatedNews = await prisma.news.update({ where: { id: idNum }, data });

    await logOperation({
      action: '更新新闻',
      status: 200,
      details: { id: updatedNews.id, title: updatedNews.title },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'PUT',
      path: `/api/news/${id}`
    });

    return NextResponse.json({
      data: updatedNews,
      success: true,
    });
  } catch (error) {
    return requestFailure(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await readManager(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isSafeInteger(idNum) || idNum <= 0 || idNum > 2147483647) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    await prisma.news.delete({
      where: { id: idNum },
    });

    await logOperation({
      action: '删除新闻',
      status: 200,
      details: { id },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'DELETE',
      path: `/api/news/${id}`
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'News not found or failed to delete' }, { status: 404 });
  }
}
