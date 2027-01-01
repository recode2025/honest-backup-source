import { z } from 'zod'
import { input, manage, requireValid } from '@/lib/api'
import { prisma } from '@/lib/prisma'
import { url, translated, heading, order, id } from '@/lib/content'

const slide = z.object({
  id: id.optional(), eyebrow: z.string().trim().max(64), title: heading,
  description: translated(600), action: heading, image: url, href: url, order, enabled: z.boolean(),
})

export function GET(request: Request) {
  return manage(request, '', () => prisma.heroSlide.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] }))
}
export function POST(request: Request) {
  return manage(request, '更新首页轮播', async () => {
    const { id, ...data } = await input(request, slide)
    return prisma.$transaction(async tx => {
      const other = await tx.heroSlide.count({ where: { id: id ? { not: id } : undefined, enabled: true } })
      requireValid(data.enabled || other > 0, '首页至少保留一张可用的轮播图')
      requireValid(!data.enabled || other < 6, '请先停用其他轮播图，首页最多展示 6 张')
      return id ? tx.heroSlide.update({ where: { id }, data }) : tx.heroSlide.create({ data })
    }, { isolationLevel: 'Serializable' })
  })
}
export function DELETE(request: Request) {
  return manage(request, '删除首页轮播', async () => {
    const { id: key } = await input(request, z.object({ id }))
    return prisma.$transaction(async tx => {
      requireValid(await tx.heroSlide.count({ where: { enabled: true, id: { not: key } } }), '首页至少保留一张可用的轮播图')
      await tx.heroSlide.delete({ where: { id: key } })
      return { success: true }
    }, { isolationLevel: 'Serializable' })
  })
}
