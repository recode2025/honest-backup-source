import { after } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { run, requireValid, ApiError } from '@/lib/api'
import { checkCaptcha } from '@/lib/captcha'
import { notifyInquiry } from '@/lib/email'
import { getClientIp } from '@/lib/audit'
import { validDrawings, maxDrawingBytes } from '@/lib/drawings'
import { rateLimit } from '@/lib/rate-limit'
import { getLocalizedContent } from '@/utils/locale'

const limiter = rateLimit({ interval: 60000, uniqueTokenPerInterval: 5000 })
const submission = z.object({
  name: z.string().trim().min(1).max(80), company: z.string().trim().max(200).default(''),
  email: z.string().trim().pipe(z.union([z.email(), z.literal('')])).default(''), wechat: z.string().trim().max(80).default(''),
  message: z.string().trim().min(1).max(5000), productId: z.coerce.number().int().positive().max(2147483647).nullish(),
  captchaInput: z.string().trim().min(1).max(10), captchaToken: z.string().uuid(),
})

export function POST(request: Request) {
  return run(async () => {
    requireValid(limiter.check(8, await getClientIp()), '请稍后再试', 429, 'later')
    requireValid(Number(request.headers.get('content-length')) <= maxDrawingBytes + 256 * 1024, '附件过大', 413, 'badUpload')
    const isForm = request.headers.get('content-type')?.startsWith('multipart/form-data')
    const data = isForm ? await request.formData().catch(() => { throw new ApiError('表单格式不正确') }) : null
    const body = data ? Object.fromEntries(data) : await request.json().catch(() => null)
    const { name, company, email, wechat, message, productId, captchaInput, captchaToken } = submission.parse(body)
    requireValid(email || wechat, '请填写邮箱或微信号', 400, 'contactRequired')
    const files = data ? [...data.values()].filter((entry): entry is File => typeof entry !== 'string') : []
    requireValid(validDrawings(files), '图纸格式或大小不正确', 400, 'badUpload')
    await checkCaptcha(captchaToken, captchaInput)
    const product = productId ? await prisma.product.findUnique({ where: { id: productId, status: 'active' }, select: { name: true } }) : null
    requireValid(!productId || product, '产品已下架', 400, 'productGone')
    const drawings = await Promise.all(files.map(async file => ({
      filename: file.name.replace(/[\/\\\p{Cc}]/gu, '_'), size: file.size, content: Buffer.from(await file.arrayBuffer()),
    })))
    const { id } = await prisma.inquiry.create({
      data: { name, company, email, wechat, message, productId, attachments: { create: drawings } }, select: { id: true },
    })
    after(() => notifyInquiry({ id, name, company, email, wechat, message, product: getLocalizedContent(product?.name, 'zh'), attachments: drawings.length }))
    return { success: true }
  })
}
