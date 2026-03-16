import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSiteConfig, invalidateSiteConfigCache } from '@/lib/config';
import { Prisma } from '@prisma/client';
import { logOperation } from '@/lib/audit';

export async function GET() {
  try {
    const config = await getSiteConfig();
    return NextResponse.json(config);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch config' }, { status: 500 });
  }
}

import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';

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
    
    // Body is an object like { title: '...', description: '...' }
    // We need to upsert each key
    const operations: Prisma.PrismaPromise<unknown>[] = [];
    for (const [key, value] of Object.entries(body)) {
        if (key === 'oss_access_key_secret' && value === '******') {
            continue;
        }

        let stringValue = '';
        if (typeof value === 'object' && value !== null) {
            stringValue = JSON.stringify(value);
        } else {
            stringValue = String(value);
        }

        operations.push(prisma.siteSetting.upsert({
            where: { key },
            update: { value: stringValue },
            create: { key, value: stringValue },
        }));
    }

    if (operations.length > 0) {
        await prisma.$transaction(operations);
        invalidateSiteConfigCache();
        
        await logOperation({
            action: '更新网站配置',
            status: 200,
            details: { updatedKeys: Object.keys(body) },
            operator: getPayloadString(user, 'username') || 'system',
            method: 'POST',
            path: '/api/config'
        });
    }

    // Return the updated config object
    const settings = await prisma.siteSetting.findMany();
    const config = settings.reduce((acc: Record<string, string>, setting: { key: string; value: string }) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    return NextResponse.json(config);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to update config' }, { status: 500 });
  }
}
