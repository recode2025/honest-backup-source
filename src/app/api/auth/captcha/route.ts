import { NextResponse } from 'next/server';
import svgCaptcha from 'svg-captcha';
import { createCaptchaToken } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { clientAddress } from '@/lib/request-policy';
import path from 'path';

export const dynamic = 'force-dynamic';
const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 1000 });

// Fix for svg-captcha font loading in Next.js
// We explicitly point to the font file in node_modules
try {
  const fontPath = path.resolve('./node_modules/svg-captcha/fonts/Comismsh.ttf');
  svgCaptcha.loadFont(fontPath);
} catch (e) {
  console.warn('Failed to load font for svg-captcha:', e);
}

export async function GET(request: Request) {
  if (!limiter.check(30, clientAddress(request.headers))) {
    return NextResponse.json({ error: '刷新过于频繁，请稍后重试' }, { status: 429 });
  }
  try {
    const captcha = svgCaptcha.create({
      size: 4,
      ignoreChars: '0o1i',
      noise: 1,
      color: false,
      width: 120,
      height: 40,
      fontSize: 45,
    });

    const token = await createCaptchaToken(captcha.text);

    return NextResponse.json({
      svg: captcha.data,
      token
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      }
    });
  } catch {
    return NextResponse.json({ error: '验证码暂不可用' }, { status: 503 });
  }
}
