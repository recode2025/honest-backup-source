import { headers } from 'next/headers';
import { prisma } from './prisma';
import { Prisma } from '@prisma/client';

export async function getClientIp() {
  const headersList = await headers();
  if (process.env.TRUST_PROXY === 'true') {
    const value = headersList.get('ali-cdn-real-ip') || headersList.get('x-real-ip') || headersList.get('x-forwarded-for')?.split(',')[0]
    if (value) return value.trim().slice(0, 64)
  }
  return headersList.get('x-forwarded-for')?.split(',').at(-1)?.trim().slice(0, 64) || '127.0.0.1'
}

export async function logOperation(params: {
  action: string;
  status?: number;
  details?: Record<string, unknown>;
  operator?: string;
  method?: string;
  path?: string;
}) {
  try {
    const ip = await getClientIp();
    const headersList = await headers();
    const userAgent = headersList.get('user-agent') || undefined;

    await prisma.operationLog.create({
      data: {
        action: params.action,
        status: params.status,
        details: params.details ? (params.details as Prisma.InputJsonValue) : undefined,
        ip,
        userAgent,
        operator: params.operator || 'system',
        method: params.method,
        path: params.path,
      },
    });
  } catch (error) {
    console.error('Failed to create operation log:', error);
    // Don't throw, we don't want logging to break the application
  }
}
