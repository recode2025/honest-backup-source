import { PrismaClient } from '@prisma/client';
import type { PrismaClient as GeneratedPrismaClient } from '.prisma/client';

const globalForPrisma = global as unknown as { prisma: GeneratedPrismaClient; prismaNew: GeneratedPrismaClient };

export const prisma: GeneratedPrismaClient =
  globalForPrisma.prismaNew ||
  (new PrismaClient({
    log: ['query'],
  }) as GeneratedPrismaClient);

if (process.env.NODE_ENV !== 'production') globalForPrisma.prismaNew = prisma;
