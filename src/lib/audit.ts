import { headers } from 'next/headers';
import { prisma } from './prisma';
import { Prisma } from '@prisma/client';

export async function getClientIp() {
  const headersList = await headers();
  // Aliyun CDN usually uses 'x-forwarded-for' or 'ali-cdn-real-ip'
  const aliRealIp = headersList.get('ali-cdn-real-ip');
  if (aliRealIp) return aliRealIp;

  const forwardedFor = headersList.get('x-forwarded-for');
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim();
  }

  return headersList.get('x-real-ip') || 'unknown';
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
