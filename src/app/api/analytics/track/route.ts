import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { getClientIp } from '@/lib/audit'
import { input, requireValid, run } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'

const limiter = rateLimit({ interval: 60000, uniqueTokenPerInterval: 10000 })

export function POST(request: Request) {
  return run(async () => {
    const ip = await getClientIp()
    requireValid(limiter.check(120, ip), '请稍后再试', 429)
    const fields = await input(request, z.object({ path: z.string().max(512).regex(/^\/(zh|en|ja)(\/|$)/), locale: z.enum(['zh', 'en', 'ja']) }))
    await prisma.pageView.create({ data: { ...fields, ip, userAgent: request.headers.get('user-agent')?.slice(0, 512) } })
    return { success: true }
  })
}
