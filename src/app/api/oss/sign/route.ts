import { NextRequest, NextResponse } from 'next/server';
import OSS from 'ali-oss';
import { getOssConfig } from '@/lib/oss';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function GET(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get('scope');
  const isPublic = scope === 'public';
  let operator = 'anonymous';

  if (!isPublic) {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    operator = (user as { username?: string }).username || 'system';
  }

  const config = await getOssConfig();

  if (!config) {
    // Return mock data for development if envs are missing
    return NextResponse.json({
      accessId: 'mock-access-id',
      policy: 'mock-policy',
      signature: 'mock-signature',
      dir: isPublic ? 'public/inquiries/' : 'uploads/',
      host: 'http://localhost:3000/mock-oss',
      expire: Date.now() + 3600 * 1000,
      mock: true,
    });
  }

  // In a real scenario with private bucket, we might want to generate a PUT signature
  // or return STS token. For simple direct upload from browser:
  try {
    const client = new OSS(config);
    
    const date = new Date();
    date.setSeconds(date.getSeconds() + 3600);
    const policy = {
      expiration: date.toISOString(), // request expires in 1 hour
      conditions: [
        ['content-length-range', 0, isPublic ? 20971520 : 1048576000],
        // ['starts-with', '$key', 'uploads/'],
      ],
    };

    const formData = await client.calculatePostSignature(policy);
    
    const host = config.endpoint 
      ? (config.endpoint.startsWith('http') ? config.endpoint : `https://${config.endpoint}`)
      : `https://${config.bucket}.${config.region}.aliyuncs.com`;

    if (!isPublic) {
      await logOperation({
        action: '获取OSS签名',
        status: 200,
        details: { scope: 'private', dir: 'uploads/' },
        operator,
        method: 'GET',
        path: '/api/oss/sign'
      });
    }

    return NextResponse.json({
      accessId: formData.OSSAccessKeyId,
      policy: formData.policy,
      signature: formData.Signature,
      dir: isPublic ? 'public/inquiries/' : 'uploads/',
      host,
      expire: date.getTime(),
    });
  } catch (error) {
    console.error('OSS Sign Error:', error);
    await logOperation({
        action: '获取OSS签名失败',
        status: 500,
        details: { error: String(error) },
        operator,
        method: 'GET',
        path: '/api/oss/sign'
    });
    return NextResponse.json({ error: 'Failed to sign OSS request' }, { status: 500 });
  }
}
