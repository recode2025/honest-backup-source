import { z } from 'zod'
import { manage, input, requireValid } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { PUBLIC_KEYS } from '@/lib/config'
import { getOssConfig } from '@/lib/oss'
import { validLink } from '@/lib/links'

export function POST(request: Request) {
  return manage(request, '检查并转换图片地址', async () => {
    const { dryRun, customDomain } = await input(request, z.object({ dryRun: z.boolean().default(true), customDomain: z.string().max(512).optional() }))
    const domain = customDomain || (await getOssConfig())?.domain
    requireValid(domain && validLink(domain) && domain.startsWith('https://'), '请先设置 HTTPS 域名')
    const settings = await prisma.siteSetting.findMany({ where: { key: { in: PUBLIC_KEYS }, value: { startsWith: '/api/oss/proxy/uploads/' } } })
    const updates = settings.map(({ key, value }) => ({ key, oldValue: value, newValue: value.replace('/api/oss/proxy', domain.replace(/\/$/, '')) }))
    if (!dryRun) await prisma.$transaction(updates.map(({ key, newValue }) => prisma.siteSetting.update({ where: { key }, data: { value: newValue } })))
    return { success: true, dryRun, updatesFound: updates.length, updates }
  })
}
