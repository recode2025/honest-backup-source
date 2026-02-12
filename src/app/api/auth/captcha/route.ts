import { NextResponse } from 'next/server';
import svgCaptcha from 'svg-captcha';
import { signToken } from '@/lib/auth';
import path from 'path';

export const dynamic = 'force-dynamic';

// Fix for svg-captcha font loading in Next.js
// We explicitly point to the font file in node_modules
try {
  const fontPath = path.resolve('./node_modules/svg-captcha/fonts/Comismsh.ttf');
  svgCaptcha.loadFont(fontPath);
} catch (e) {
  console.warn('Failed to load font for svg-captcha:', e);
}

export async function GET() {
  try {
    const captcha = svgCaptcha.create({
      size: 4,
      ignoreChars: '0o1i',
      noise: 1,
      color: true,
      width: 120,
      height: 40,
      fontSize: 45,
    });

    // Sign the captcha text into a short-lived token
    // Using 5 minutes expiration for captcha
    const token = await signToken({ 
      captcha: captcha.text.toLowerCase(),
      type: 'captcha'
    }, '5m'); 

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
  } catch (error) {
    console.error('Captcha generation error:', error);
    return NextResponse.json({ error: '验证码生成失败' }, { status: 500 });
  }
}
