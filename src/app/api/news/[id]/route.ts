import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const idNum = Number(id);
    if (isNaN(idNum)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const newsItem = await prisma.news.findUnique({
      where: { id: idNum },
    });
    
    if (!newsItem) {
      return NextResponse.json({ error: 'News not found' }, { status: 404 });
    }
    return NextResponse.json(newsItem);
  } catch (error) {
    console.error(error);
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
    const user = await verifyToken(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const idNum = Number(id);
    if (isNaN(idNum)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const body = await request.json();
    const updateData = { ...body };
    delete updateData.id;
    delete updateData.createdAt;
    delete updateData.updatedAt;

    if (updateData.date) {
        updateData.date = new Date(updateData.date);
    }

    const updatedNews = await prisma.news.update({
      where: { id: idNum },
      data: updateData,
    });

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
    console.error(error);
    return NextResponse.json({ error: 'Failed to update news', success: false }, { status: 500 });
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
    const user = await verifyToken(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const idNum = Number(id);
    if (isNaN(idNum)) {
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
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'News not found or failed to delete' }, { status: 404 });
  }
}
