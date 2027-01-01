import svgCaptcha from 'svg-captcha'
import { prisma } from '@/lib/prisma'
import { requireValid, run } from '@/lib/api'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/audit'

const limiter = rateLimit({ interval: 60000, uniqueTokenPerInterval: 5000 })

export function GET() {
  return run(async () => {
    requireValid(limiter.check(35, await getClientIp()), '请稍后再试', 429)
    const { data, text } = svgCaptcha.create({
      size: 4, charPreset: '3467ACDEFGHKMNPRTUVWXY', noise: 1, color: false, width: 118, height: 42, fontSize: 40,
    })
    const [, challenge] = await prisma.$transaction([
      prisma.verificationCode.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
      prisma.verificationCode.create({ data: { answer: text.toLowerCase(), expiresAt: new Date(Date.now() + 5 * 60000) } }),
    ])
    return { svg: data, token: challenge.id }
  })
}
