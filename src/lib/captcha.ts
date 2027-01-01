import { prisma } from './prisma'
import { requireValid } from './api'

export async function checkCaptcha(token: string, value: string) {
  // A wrong answer consumes the challenge too. A second concurrent use cannot succeed.
  const code = await prisma.verificationCode.delete({ where: { id: token } }).catch((err: { code?: string }) => {
    if (err.code === 'P2025') return null
    throw err
  })
  requireValid(code && code.expiresAt.getTime() > Date.now() && code.answer === value.trim().toLowerCase(),
    '验证码不正确或已过期，请重试', 400, 'captcha')
}
