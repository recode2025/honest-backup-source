import { z } from 'zod'
import { input, manage, run } from '@/lib/api'
import { heading, url } from '@/lib/content'
import { prisma } from '@/lib/prisma'

const links = z.array(z.object({
  href: url, label: heading, icon: z.string().max(64).regex(/^[A-Z][A-Za-z]+Outlined$/).nullish(),
})).min(1).max(20).refine(list => new Set(list.map(item => item.href)).size === list.length, '请勿重复添加相同链接')

export function GET() {
  return run(() => prisma.navbarItem.findMany({ orderBy: { order: 'asc' } }))
}

export function POST(request: Request) {
  return manage(request, '更新导航菜单', async () => {
    const entries = await input(request, links)
    return prisma.$transaction(async tx => {
      await tx.navbarItem.deleteMany()
      await tx.navbarItem.createMany({ data: entries.map((item, order) => ({ ...item, order })) })
      return tx.navbarItem.findMany({ orderBy: { order: 'asc' } })
    })
  })
}
