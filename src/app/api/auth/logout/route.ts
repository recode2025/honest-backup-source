import { NextResponse } from 'next/server';
import { logOperation } from '@/lib/audit';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';

export async function POST() {
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  let username = 'unknown';
  
  if (token) {
    const user = await verifyToken(token);
    if (user) {
        username = getPayloadString(user, 'username') || 'unknown';
    }
  }

  await logOperation({
      action: '管理员退出登录',
      status: 200,
      operator: username,
      method: 'POST',
      path: '/api/auth/logout'
  });

  const response = NextResponse.json({ success: true });
  response.cookies.set('admin_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' && process.env.SECURE_COOKIES === 'true',
    sameSite: 'lax',
    maxAge: 0,
    path: '/',
  });
  return response;
}
