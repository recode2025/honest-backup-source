import { readJsonObject, requestFailure } from '@/lib/request-policy';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { logOperation } from '@/lib/audit';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { readManager } from '@/lib/session';
import { getPasswordError, validRole } from '@/lib/password-policy';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await readManager(token);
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

    const user = await readManager(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await readJsonObject(request);
    const { username, password, role: requestedRole } = body;

    if (typeof username !== 'string' || !username.trim() || username.length > 80 ||
        typeof password !== 'string' || !validRole(requestedRole)) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    const passwordError = getPasswordError(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const newUser = await prisma.user.create({
      data: {
        username: username.trim(),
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
    return requestFailure(error);
  }
}
