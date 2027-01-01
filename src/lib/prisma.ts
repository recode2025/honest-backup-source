import { PrismaClient } from '@prisma/client'

const singleton = globalThis as typeof globalThis & { prisma?: PrismaClient }
export const prisma = singleton.prisma ?? new PrismaClient({ log: ['error'] })
if (process.env.NODE_ENV !== 'production') singleton.prisma = prisma
