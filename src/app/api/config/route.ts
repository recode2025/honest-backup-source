import { z } from 'zod'
import { PRIVATE_KEYS, PUBLIC_KEYS, SECRET_KEYS, readSettings } from '@/lib/config'
import { prisma } from '@/lib/prisma'
import { input, manage, run, requireValid } from '@/lib/api'
import { validLink } from '@/lib/links'

const keys = new Set([...PUBLIC_KEYS, ...PRIVATE_KEYS])
export function GET(request: Request) {
  return new URL(request.url).searchParams.get('scope') === 'admin'
    ? manage(request, '', () => readSettings(true)) : run(() => readSettings())
}

export function POST(request: Request) {
  return manage(request, '更新网站设置', async () => {
    const fields = await input(request, z.record(z.string(), z.string().max(24000)))
    const updates = Object.entries(fields).filter(([key, value]) => keys.has(key) && !(SECRET_KEYS.has(key) && value === '******'))
    requireValid(updates.length > 0, '没有可保存的设置')
    for (const [key, value] of updates) {
      if (!value) continue
      if (/^(logo|wechatQr|profileUrl|hero_\w+_bg|home_\w+_image(_\d+)?)$/.test(key))
        requireValid(validLink(value), '请使用站内路径或完整的网址')
      if (key === 'siteUrl') requireValid(validLink(value) && /^https?:\/\//.test(value), '网站地址需要包含 http 或 https')
      if (key === 'theme_primary_color') requireValid(/^#[a-f0-9]{6}$/i.test(value), '请选择有效的主题色')
      if (key === 'smtp_port') requireValid(/^\d{1,5}$/.test(value) && Number(value) > 0 && Number(value) <= 65535, '邮件端口不正确')
      if (key === 'storage_provider') requireValid(['local', 'oss'].includes(value), '请选择存储方式')
      if (key === 'email') requireValid(z.email().safeParse(value).success, '请检查联系邮箱')
    }
    await prisma.$transaction(updates.map(([key, value]) => prisma.siteSetting.upsert({
      where: { key }, update: { value }, create: { key, value },
    })))
    return readSettings(true)
  })
}
