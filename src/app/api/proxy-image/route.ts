import { NextRequest, NextResponse } from 'next/server';
import OSS from 'ali-oss';
import { getOssConfig } from '@/lib/oss';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const key = searchParams.get('key');

  if (!key) {
    return NextResponse.json({ error: 'Key is required' }, { status: 400 });
  }

  const config = await getOssConfig();

  // Handle local mock mode or missing envs
  if (!config) {
     if (key.startsWith('http')) {
        return NextResponse.redirect(key);
     }
     return NextResponse.redirect(`http://localhost:3000/mock-oss/${key}`);
  }

  try {
    const client = new OSS(config);

    let objectName = key;
    // If key is a full URL, try to extract the object name
    if (key.startsWith('http')) {
        try {
            const urlObj = new URL(key);
            // Assuming standard OSS URL format: https://bucket.region.aliyuncs.com/objectName
            // or https://custom-domain/objectName
            // We just take the pathname without the leading slash
            objectName = urlObj.pathname.substring(1); 
        } catch {
        }
    }

    // Try to get the file content directly
    const result = await client.get(objectName);
    
    // Determine content type from OSS headers
    const headers = result.res.headers as Record<string, string>;
    const contentType = headers['content-type'] || 'application/octet-stream';
 
    // Return the file content
    return new NextResponse(result.content as any, {
        headers: {
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000, immutable'
        }
    });

  } catch (error) {
    console.error('Proxy Image Error:', error);
    return NextResponse.json({ error: 'Failed to fetch image' }, { status: 500 });
  }
}
