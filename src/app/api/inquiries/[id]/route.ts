import { readJsonObject, requestFailure, RequestError } from '@/lib/request-policy';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { readManager } from '@/lib/session';
import { logOperation } from '@/lib/audit';

const statuses = new Set(['unread', 'read', 'replied']);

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
    if (!Number.isSafeInteger(idNum) || idNum < 1) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const body = await readJsonObject(request);
    const { status, expectedUpdatedAt } = body ?? {};
    if (typeof status !== 'string' || !statuses.has(status)) {
      return NextResponse.json({ error: '请选择有效的询盘状态' }, { status: 400 });
    }
    if (expectedUpdatedAt !== undefined && (typeof expectedUpdatedAt !== 'string' || !Number.isFinite(Date.parse(expectedUpdatedAt)))) {
      return NextResponse.json({ error: '询盘版本无效，请刷新后重试' }, { status: 400 });
    }

    // Compare the version in the same UPDATE so a delayed read cannot undo a newer reply.
    const updatedInquiry = await prisma.inquiry.update({
      where: { id: idNum, ...(expectedUpdatedAt && { updatedAt: new Date(expectedUpdatedAt) }) },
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
    if (error instanceof RequestError) return requestFailure(error);
    if (error instanceof Error && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: '该询盘已更新或被删除，请查看最新状态后重试' }, { status: 409 });
    }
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
    const user = await readManager(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isSafeInteger(idNum) || idNum < 1) {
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
