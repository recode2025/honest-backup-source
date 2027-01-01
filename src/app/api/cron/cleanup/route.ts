import { run, requireValid } from '@/lib/api'
import { prisma } from '@/lib/prisma'

export function GET(request: Request) {
  return run(async () => {
    const secret = process.env.CRON_SECRET
    requireValid(secret && request.headers.get('authorization') === 'Bearer ' + secret, '未授权', 401)
    const deleted = await prisma.pageView.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 30 * 86400000) } } })
    return { success: true, deletedCount: deleted.count }
  })
}
