
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function POST(req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await verifyToken(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { baiduToken, urls } = await req.json();
    
    if (!baiduToken || !urls) {
      return NextResponse.json({ success: false, message: 'Missing token or URLs' }, { status: 400 });
    }

    const urlList = urls.split('\n').map((u: string) => u.trim()).filter((u: string) => u);
    
    if (urlList.length === 0) {
      return NextResponse.json({ success: false, message: 'No valid URLs' });
    }

    // Get site domain from config or assume
    // Ideally we should get it from SiteSetting or Env
    const siteConfig = await prisma.siteSetting.findUnique({ where: { key: 'siteUrl' } });
    const siteUrl = siteConfig?.value || 'https://honest-website.vercel.app'; // Fallback

    // Push to Baidu
    const baiduApi = `http://data.zz.baidu.com/urls?site=${siteUrl}&token=${baiduToken}`;
    
    const baiduRes = await fetch(baiduApi, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: urlList.join('\n'),
    });

    const baiduResult = await baiduRes.json();

// Log the operation
    await logOperation({
      action: 'SEO推送',
      details: { baiduResult, urls: urlList },
      status: baiduRes.ok ? 200 : 500,
      operator: (user as { username?: string }).username || 'system',
      method: 'POST',
      path: '/api/seo/push',
    });

    return NextResponse.json({ 
      success: true, 
      result: baiduResult 
    });

  } catch (error) {
    console.error('SEO Push error:', error);
    return NextResponse.json({ success: false, message: 'Internal Error' }, { status: 500 });
  }
}
