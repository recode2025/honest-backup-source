import { manage } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { confirmPassword } from '@/lib/admin-password'

export function GET(request: Request) {
  return manage(request, '', async () => {
    const search = new URL(request.url).searchParams
    const page = Math.min(100000, Math.max(1, parseInt(search.get('current') || '') || 1))
    const take = Math.min(100, Math.max(1, parseInt(search.get('pageSize') || '') || 20))
    const contains = search.get('q')?.trim().slice(0, 80)
    const where = contains ? { OR: [{ operator: { contains } }, { action: { contains } }, { path: { contains } }] } : {}
    const [data, total] = await Promise.all([
      prisma.operationLog.findMany({ orderBy: { createdAt: 'desc' }, skip: (page - 1) * take, take, where,
        select: { id: true, action: true, method: true, path: true, status: true, ip: true, operator: true, createdAt: true },
      }), prisma.operationLog.count({ where }),
    ])
    return { data, total, success: true }
  })
}

export function DELETE(request: Request) {
  return manage(request, '清空操作日志', async user => {
    await confirmPassword(request, user)
    return prisma.operationLog.deleteMany()
  })
}
