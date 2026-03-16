import { NextRequest, NextResponse } from 'next/server';
import OSS from 'ali-oss';
import { getOssConfig, buildDirectOssUrl } from '@/lib/oss';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { logOperation } from '@/lib/audit';
import { validateFileUpload } from '@/lib/security';
import { rateLimit } from '@/lib/rate-limit';
import path from 'path';
import { mkdir, writeFile } from 'fs/promises';

// Rate limiter: 10 uploads per minute per user/IP
const limiter = rateLimit({
  interval: 60 * 1000,
  uniqueTokenPerInterval: 500,
});

export async function POST(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
              request.headers.get('x-real-ip') ||
              'unknown';
    const isAllowed = await limiter.check(10, ip);

    if (!isAllowed) {
      return NextResponse.json(
        { error: 'Too many upload requests. Please try again later.' },
        { status: 429 }
      );
    }

    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    let operator = 'anonymous';

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const scope = formData.get('scope') as string;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const validationError = validateFileUpload(file);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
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

    const config = await getOssConfig();
    if (!config) {
      console.warn('OSS config not found, falling back to local storage');

      try {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        const ext = file.name.split('.').pop() || 'jpg';
        const filename = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
        const uploadDir = path.join(process.cwd(), 'public', 'uploads');

        await mkdir(uploadDir, { recursive: true });
        const filepath = path.join(uploadDir, filename);

        await writeFile(filepath, buffer);
        const responseUrl = `/uploads/${filename}`;

        return NextResponse.json({
          url: responseUrl,
          name: filename,
          status: 'done'
        });
      } catch (localError) {
        console.error('Local upload fallback failed:', localError);
        return NextResponse.json({ error: '存储配置错误：OSS未配置且本地存储失败' }, { status: 500 });
      }
    }

    const client = new OSS(config);

    // 5. Generate Filename
    const dir = isPublic ? 'public/inquiries/' : 'uploads/';
    const ext = file.name.split('.').pop();
    const filename = `${dir}${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;

    // 6. Upload to OSS
    // Convert File to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    const result = await client.put(filename, buffer);

    // 7. Audit Log (if private)
    if (!isPublic) {
      await logOperation({
        action: `上传文件(${config.accessMode === 'direct' ? 'Direct' : 'Proxy'})`,
        status: 200,
        details: { filename, size: file.size, accessMode: config.accessMode },
        operator,
        method: 'POST',
        path: '/api/oss/upload'
      });
    }

    // 8. Return appropriate URL based on configuration
    let responseUrl: string;

    if (config.accessMode === 'direct') {
      // Return direct OSS URL (with custom domain if configured)
      responseUrl = buildDirectOssUrl(config, filename);
    } else {
      // Return proxy URL for bandwidth control
      responseUrl = `/api/oss/proxy/${filename}`;
    }

    return NextResponse.json({
        url: responseUrl,
        name: result.name,
        status: 'done'
    });

  } catch (error) {
    console.error('OSS Upload Error:', error);
    try {
      await logOperation({
        action: '上传文件失败(Internal)',
        status: 500,
        details: { error: String(error) },
        operator: 'system',
        method: 'POST',
        path: '/api/oss/upload'
      });
    } catch {}
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
