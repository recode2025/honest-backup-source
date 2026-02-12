import { NextRequest, NextResponse } from 'next/server';
import OSS from 'ali-oss';
import { getOssConfig } from '@/lib/oss';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function POST(request: NextRequest) {
  // 1. Authentication Check
  const cookieStore = await cookies();
  const token = cookieStore.get('admin_token')?.value;
  let operator = 'anonymous';

  // Check for 'public' scope if needed, but usually uploads are protected
  // For now, assume all uploads require authentication unless we specifically allow public uploads (e.g. inquiry attachments)
  // The previous OssUpload allowed public scope for inquiries. We need to support that.
  // We can check a query param or form field.
  
  // Parse FormData first to get fields
  const formData = await request.formData();
  const file = formData.get('file') as File;
  const scope = formData.get('scope') as string; // 'public' or 'private'
  
  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }

  const isPublic = scope === 'public';

  if (!isPublic) {
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const user = await verifyToken(token);
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    operator = (user as { username?: string }).username || 'system';
  }

  // 2. OSS Config
  const config = await getOssConfig();
  if (!config) {
     return NextResponse.json({ error: 'OSS Config not found' }, { status: 500 });
  }

  try {
    const client = new OSS(config);
    
    // 3. Generate Filename
    const dir = isPublic ? 'public/inquiries/' : 'uploads/';
    const ext = file.name.split('.').pop();
    const filename = `${dir}${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    // 4. Upload to OSS
    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    const result = await client.put(filename, buffer);
    
    // 5. Audit Log (if private)
    if (!isPublic) {
      await logOperation({
        action: '上传文件(Proxy)',
        status: 200,
        details: { filename, size: file.size },
        operator,
        method: 'POST',
        path: '/api/oss/upload'
      });
    }

    // 6. Return Proxy URL
    // We prefer the /api/oss/proxy/[...path] route for consistency
    const proxyUrl = `/api/oss/proxy/${filename}`;
    
    return NextResponse.json({ 
        url: proxyUrl, 
        name: result.name, 
        status: 'done' 
    });

  } catch (error) {
    console.error('OSS Upload Error:', error);
    if (!isPublic) {
        await logOperation({
            action: '上传文件失败(Proxy)',
            status: 500,
            details: { error: String(error) },
            operator,
            method: 'POST',
            path: '/api/oss/upload'
        });
    }
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
