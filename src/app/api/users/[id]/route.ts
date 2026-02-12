import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logOperation } from '@/lib/audit';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';

const getPasswordError = (value: string) => {
  if (value.length < 8 || value.length > 64) return '密码需为8-64位';
  if (!/[A-Z]/.test(value)) return '密码需包含大写字母';
  if (!/[a-z]/.test(value)) return '密码需包含小写字母';
  if (!/\d/.test(value)) return '密码需包含数字';
  if (!/[^A-Za-z0-9]/.test(value)) return '密码需包含特殊字符';
  return '';
};

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const idNum = Number(id);
    if (isNaN(idNum)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const body = await request.json();
    const { password, role } = body;
    
    const data: Record<string, unknown> = {};
    if (password) {
        const passwordError = getPasswordError(password);
        if (passwordError) {
            return NextResponse.json({ error: passwordError }, { status: 400 });
        }
        data.password = bcrypt.hashSync(password, 10);
    }
    if (role) {
        data.role = role;
    }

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
    
    return NextResponse.json({
      data: { id: updatedUser.id, username: updatedUser.username, role: updatedUser.role },
      success: true,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to update user', success: false }, { status: 500 });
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
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const idNum = Number(id);
    if (isNaN(idNum)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    // Prevent deleting the root admin user (ID 1)
    if (idNum === 1) {
      return NextResponse.json({ error: '无法删除初始管理员用户' }, { status: 403 });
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
