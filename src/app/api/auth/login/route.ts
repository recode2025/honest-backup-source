import { NextResponse } from 'next/server'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { getClientIp, logOperation } from '@/lib/audit'
import { signSession } from '@/lib/session'
import { checkCaptcha } from '@/lib/captcha'
import { prisma } from '@/lib/prisma'
import { rateLimit } from '@/lib/rate-limit'
import { input, run, requireValid } from '@/lib/api'

const limiter = rateLimit({ interval: 5 * 60000, uniqueTokenPerInterval: 5000 })
const login = z.object({
  username: z.string().trim().min(1).max(80), password: z.string().min(1).max(128),
  captchaInput: z.string().trim().min(1).max(10), captchaToken: z.string().uuid(), rememberMe: z.boolean().optional(),
})

export function POST(request: Request) {
  return run(async () => {
    requireValid(limiter.check(12, await getClientIp()), '登录尝试次数过多，请 5 分钟后重试', 429)
    const fields = await input(request, login)
    await checkCaptcha(fields.captchaToken, fields.captchaInput)
    const user = await prisma.user.findUnique({ where: { username: fields.username } })
    const ok = user && await bcrypt.compare(fields.password, user.password)
    await logOperation({ operator: fields.username, action: ok ? '登录后台' : '登录失败', path: '/api/auth/login', method: 'POST', status: ok ? 200 : 401 })
    requireValid(ok && user, '账号或密码不正确', 401)
    const maxAge = (fields.rememberMe ? 7 : 1) * 86400
    const response = NextResponse.json({ success: true, role: user.role.toLowerCase() })
    response.cookies.set('admin_token', await signSession(user, maxAge), {
      httpOnly: true, sameSite: 'lax', path: '/', maxAge,
      secure: process.env.SECURE_COOKIES === 'true' || new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https',
    })
    return response
  })
}
