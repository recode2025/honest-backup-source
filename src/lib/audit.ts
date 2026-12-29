import { headers } from 'next/headers';
import { prisma } from './prisma';
import { Prisma } from '@prisma/client';
import { clientAddress } from './request-policy';

export async function getClientIp() {
  return clientAddress(await headers());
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
    const userAgent = headersList.get('user-agent')?.slice(0, 512);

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
