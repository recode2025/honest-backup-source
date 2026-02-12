import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';
import bcrypt from 'bcryptjs';

export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('current') || '1') || 1);
    const pageSize = Math.max(1, parseInt(searchParams.get('pageSize') || '20') || 20);
    
    // Calculate skip and take
    const skip = (page - 1) * pageSize;
    
    const [logs, total] = await Promise.all([
      prisma.operationLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize,
      }),
      prisma.operationLog.count(),
    ]);

    return NextResponse.json({
      data: logs,
      total,
      success: true,
    });
  } catch (error) {
    console.error('Failed to fetch logs:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch logs' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userPayload = await verifyToken(token);
    if (!userPayload || userPayload.role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { password } = await request.json();
    if (!password) {
        return NextResponse.json({ success: false, message: 'Password required' }, { status: 400 });
    }

    // Get real user from DB to verify password
    const username = getPayloadString(userPayload, 'username');
    if (!username) {
         return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || !bcrypt.compareSync(password, user.password)) {
         await logOperation({
            action: '清空日志失败',
            status: 403,
            details: { reason: 'Invalid password' },
            operator: username,
            method: 'DELETE',
            path: '/api/logs'
        });
        return NextResponse.json({ success: false, message: '密码错误' }, { status: 403 });
    }

    // Delete all logs
    await prisma.operationLog.deleteMany({});

    // Log this operation
    await logOperation({
        action: '清空操作日志',
        status: 200,
        operator: username,
        method: 'DELETE',
        path: '/api/logs'
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to clear logs:', error);
    return NextResponse.json({ success: false, error: 'Failed to clear logs' }, { status: 500 });
  }
}
