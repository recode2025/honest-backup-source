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

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({
      data: users,
      success: true,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch users', success: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { username, password, role: requestedRole } = body;
    
    if (!username || !password || !requestedRole) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    const passwordError = getPasswordError(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    const newUser = await prisma.user.create({
      data: {
        username,
        password: hashedPassword,
        role: requestedRole,
      },
    });

    await logOperation({
        action: '创建用户',
        status: 200,
        details: { username, role: requestedRole },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'POST',
        path: '/api/users'
    });

    return NextResponse.json({
      data: { id: newUser.id, username: newUser.username, role: newUser.role },
      success: true,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to create user', success: false }, { status: 500 });
  }
}
