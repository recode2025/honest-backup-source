import { readJsonObject, sessionCookie, requestFailure } from '@/lib/request-policy';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logOperation } from '@/lib/audit';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { readManager } from '@/lib/session';
import { getPasswordError, validRole } from '@/lib/password-policy';

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await readManager(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isSafeInteger(idNum) || idNum <= 0) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const body = await readJsonObject(request);
    const { password, role } = body;

    if ((role !== undefined && !validRole(role)) || (password !== undefined && typeof password !== 'string')) {
      return NextResponse.json({ error: '角色或密码无效' }, { status: 400 });
    }
    if (role === 'EDITOR' && (idNum === user.id || idNum === 1)) {
      return NextResponse.json({ error: '不能降级当前账号或初始管理员' }, { status: 403 });
    }
    const data: { password?: string; role?: 'ADMIN' | 'EDITOR' } = {};
    if (password) {
        const passwordError = getPasswordError(password);
        if (passwordError) {
            return NextResponse.json({ error: passwordError }, { status: 400 });
        }
        data.password = await bcrypt.hash(password, 12);
    }
    if (role && user.id !== idNum) data.role = role;
    if (!Object.keys(data).length) return NextResponse.json({ success: true });

    const updatedUser = await prisma.user.update({
      where: { id: idNum },
      data,
    });

    await logOperation({
        action: '更新用户',
        status: 200,
        details: { userId: id, role: updatedUser.role },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'PUT',
        path: `/api/users/${id}`
    });

    const signInRequired = idNum === user.id;
    const response = NextResponse.json({
      signInRequired,
      data: { id: updatedUser.id, username: updatedUser.username, role: updatedUser.role },
      success: true,
    });
    if (signInRequired) response.cookies.set("admin_token", "", sessionCookie(0));
    return response;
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
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const idNum = Number(id);
    if (!Number.isSafeInteger(idNum) || idNum <= 0) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    // Prevent deleting the root admin user (ID 1)
    if (idNum === 1 || idNum === user.id) {
      return NextResponse.json({ error: '无法删除当前账号或初始管理员' }, { status: 403 });
    }

    await prisma.user.delete({
      where: { id: idNum },
    });

    await logOperation({
        action: '删除用户',
        status: 200,
        details: { userId: id },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'DELETE',
        path: `/api/users/${id}`
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'User not found or failed to delete' }, { status: 404 });
  }
}
