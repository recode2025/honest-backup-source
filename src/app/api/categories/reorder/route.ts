import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logOperation } from '@/lib/audit';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';

export async function POST(request: Request) {
  let token: string | undefined;
  try {
    const cookieStore = await cookies();
    token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await verifyToken(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { updates } = await request.json();

    if (!Array.isArray(updates)) {
      return NextResponse.json(
        { success: false, error: 'Invalid updates format' },
        { status: 400 }
      );
    }

    // Use transaction to ensure all updates succeed or fail together
    await prisma.$transaction(
      updates.map((update: { id: number; sort: number; parentId: number | null }) =>
        prisma.category.update({
          where: { id: update.id },
          data: { 
            order: update.sort,
            parentId: update.parentId 
          },
        })
      )
    );

    await logOperation({
        action: '更新分类结构',
        status: 200,
        details: { count: updates.length },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'POST',
        path: '/api/categories/reorder'
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to reorder categories:', error);
    let username = 'system';
    if (token) {
        try {
            const user = await verifyToken(token);
            if (user) {
                username = getPayloadString(user, 'username') || 'system';
            }
        } catch {}
    }

    await logOperation({
        action: '更新分类结构失败',
        status: 500,
        details: { error: String(error) },
        operator: username,
        method: 'POST',
        path: '/api/categories/reorder'
    });
    return NextResponse.json(
      { success: false, error: 'Failed to reorder categories' },
      { status: 500 }
    );
  }
}
