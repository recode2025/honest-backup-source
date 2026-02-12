import { NextRequest, NextResponse } from 'next/server';
import { signToken, verifyToken } from '@/lib/auth';
import { logOperation } from '@/lib/audit';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { rateLimit } from '@/lib/rate-limit';

const limiter = rateLimit({
  interval: 60 * 1000, // 60 seconds
  uniqueTokenPerInterval: 500, // Max 500 users per minute
});

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123'; 

export async function POST(request: NextRequest) {
  try {
    // 0. Rate Limiting
    const ip = request.headers.get('x-forwarded-for') || 'unknown';
    const isAllowed = await limiter.check(5, ip); // 5 attempts per minute

    if (!isAllowed) {
       await logOperation({
         action: '管理员登录失败',
         status: 429,
         details: { ip, reason: 'Rate limit exceeded' },
         operator: 'system',
         method: 'POST',
         path: '/api/auth/login'
       });
       return NextResponse.json(
         { success: false, message: '登录尝试次数过多，请1分钟后再试' },
         { status: 429 }
       );
    }

    const body = await request.json();
    const { username, password, captchaInput, captchaToken, rememberMe } = body;

    // 1. Verify Captcha
    if (!captchaInput || !captchaToken) {
       await logOperation({
         action: '管理员登录失败',
         status: 400,
         details: { username, reason: 'Captcha required' },
         operator: username || 'unknown',
         method: 'POST',
         path: '/api/auth/login'
       });
       return NextResponse.json(
        { success: false, message: '验证码不能为空' },
        { status: 400 }
      );
    }

    const payload = await verifyToken(captchaToken);
    if (!payload || !payload.captcha || (payload.captcha as string) !== captchaInput.toLowerCase()) {
      await logOperation({
         action: '管理员登录失败',
         status: 400,
         details: { username, reason: 'Invalid captcha' },
         operator: username || 'unknown',
         method: 'POST',
         path: '/api/auth/login'
       });
      return NextResponse.json(
        { success: false, message: '验证码错误' },
        { status: 400 }
      );
    }

    // 2. Auto-seed Admin if no users exist
    const userCount = await prisma.user.count();
    if (userCount === 0) {
       const hashedPassword = bcrypt.hashSync(ADMIN_PASSWORD, 10);
       try {
         await prisma.user.create({
           data: {
             username: ADMIN_USERNAME,
             password: hashedPassword,
             role: 'ADMIN',
           }
         });
         console.log('Seeded default admin user');
       } catch (e) {
         console.error('Failed to seed admin user:', e);
       }
    }

    // 3. Verify Credentials against DB
    const user = await prisma.user.findUnique({ where: { username } });

    if (user && bcrypt.compareSync(password, user.password)) {
      // Create JWT
      const token = await signToken({ 
        username: user.username, 
        role: user.role.toLowerCase(), // 'admin' or 'editor'
        id: user.id
      });
      
      const response = NextResponse.json({ success: true, role: user.role.toLowerCase() });
      
      // Determine expiration: 1 day by default, or 7 days if "Remember Me" is checked
      // Or if strictly following user request: Session (close browser to clear) vs 1 Day
      // User request: "1天 后自动失效退出登录 如果要保持登录状态 需要再login页面进行勾选"
      // Interpretation: Default = Session (or short time)? OR Default = 1 Day?
      // Re-reading: "1天 后自动失效退出登录" -> Sounds like default behavior is 1 day expiration.
      // "如果要保持登录状态" -> "Remember Me" extends it? Or maybe "Remember Me" = 1 Day, Default = Session?
      // Common pattern: Default = Session, Remember Me = Long Term (e.g. 7-30 days).
      // Let's implement: Default = 1 Day (as requested "1天 后自动失效"), Remember Me = 7 Days.
      // Wait, "1天 后自动失效... 如果要保持... 需要勾选" implies the checkbox enables the "Keep me logged in" which usually means longer than standard.
      // Let's stick to: Default = 1 Day, Remember Me = 7 Days.
      
      const maxAge = rememberMe ? 60 * 60 * 24 * 7 : 60 * 60 * 24; // 7 days vs 1 day

      // Set HttpOnly cookie
      // NOTE: In production (without SSL), secure: true will cause the browser to reject the cookie over HTTP.
      // Since user might deploy to HTTP (IP based), we relax this check or make it conditional.
      // Ideally, we should check request.url protocol, but behind proxy it might be tricky.
      // For this specific use case ("local port", "no docker"), we assume HTTP is possible.
      response.cookies.set('admin_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production' && process.env.SECURE_COOKIES === 'true', 
        sameSite: 'lax', // Relaxed from strict to allow navigation flow
        maxAge: maxAge,
        path: '/',
      });

      await logOperation({
        action: '管理员登录',
        status: 200,
        details: { username, role: user.role },
        operator: username,
        method: 'POST',
        path: '/api/auth/login'
      });

      return response;
    }

    await logOperation({
      action: '管理员登录失败',
      status: 401,
      details: { username, reason: 'Invalid credentials' },
      operator: username || 'unknown',
      method: 'POST',
      path: '/api/auth/login'
    });

    return NextResponse.json(
      { success: false, message: '用户名或密码错误' },
      { status: 401 }
    );
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: '服务器内部错误' },
      { status: 500 }
    );
  }
}
