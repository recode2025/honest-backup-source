import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { input, requireValid } from './api'
import { rateLimit } from './rate-limit'
import { prisma } from './prisma'
import type { Session } from './session'

const limiter = rateLimit({ interval: 5 * 60000, uniqueTokenPerInterval: 1000 })

export async function confirmPassword(request: Request, session: Session) {
  requireValid(limiter.check(6, String(session.id)), '请稍后再试', 429)
  const { password } = await input(request, z.object({ password: z.string().min(1).max(128) }))
  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { password: true } })
  requireValid(user && await bcrypt.compare(password, user.password), '密码不正确', 403)
}
