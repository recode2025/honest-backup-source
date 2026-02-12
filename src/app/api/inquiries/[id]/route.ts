import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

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
    const { status } = body;

    const updatedInquiry = await prisma.inquiry.update({
      where: { id: idNum },
      data: { status },
    });

    await logOperation({
      action: '更新询盘状态',
      status: 200,
      details: { id: updatedInquiry.id, status: updatedInquiry.status },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'PUT',
      path: `/api/inquiries/${id}`
    });
    
    return NextResponse.json({
      data: updatedInquiry,
      success: true,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to update inquiry', success: false }, { status: 500 });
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

    await prisma.inquiry.delete({
      where: { id: idNum },
    });

    await logOperation({
      action: '删除询盘',
      status: 200,
      details: { id },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'DELETE',
      path: `/api/inquiries/${id}`
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Inquiry not found or failed to delete' }, { status: 404 });
  }
}
