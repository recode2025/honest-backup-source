import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await verifyToken(token);
    const role = getPayloadString(user, 'role');
    if (!user || role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { dryRun = true, customDomain = '' } = body;

    // Find all site settings that contain proxy URLs
    const settings = await prisma.siteSetting.findMany();

    const updates: Array<{ key: string; oldValue: string; newValue: string }> = [];

    for (const setting of settings) {
      if (setting.value && setting.value.includes('/api/oss/proxy/')) {
        let newValue = setting.value;

        // Convert proxy URLs to direct OSS URLs
        const proxyUrlPattern = /\/api\/oss\/proxy\/([^\s"']+)/g;
        newValue = newValue.replace(proxyUrlPattern, (match, objectPath) => {
          if (customDomain) {
            return `${customDomain.replace(/\/$/, '')}/${objectPath}`;
          } else {
            return `https://resor-honest.oss-cn-beijing.aliyuncs.com/${objectPath}`;
          }
        });

        if (newValue !== setting.value) {
          updates.push({
            key: setting.key,
            oldValue: setting.value,
            newValue: newValue
          });
        }
      }
    }

    if (!dryRun) {
      // Actually perform the updates
      const operations = updates.map(update =>
        prisma.siteSetting.update({
          where: { key: update.key },
          data: { value: update.newValue }
        })
      );

      await prisma.$transaction(operations);

      await logOperation({
        action: '批量转换图片URL为直接访问',
        status: 200,
        details: { updatesCount: updates.length },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'POST',
        path: '/api/manager/convert-urls'
      });
    }

    return NextResponse.json({
      success: true,
      dryRun,
      updatesFound: updates.length,
      updates: dryRun ? updates : undefined,
      message: dryRun
        ? `Found ${updates.length} settings with proxy URLs that can be converted`
        : `Successfully converted ${updates.length} proxy URLs to direct OSS URLs`
    });

  } catch (error) {
    console.error('URL conversion error:', error);
    return NextResponse.json({ error: 'Failed to convert URLs' }, { status: 500 });
  }
}