import type { MetadataRoute } from 'next'
import { prisma } from '@/lib/prisma'
import { siteInfo } from '@/lib/site'
import { routing } from '@/i18n/routing'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [info, products, news] = await Promise.all([
    siteInfo('zh'),
    prisma.product.findMany({ where: { status: 'active' }, select: { id: true, updatedAt: true } }),
    prisma.news.findMany({ where: { status: 'published', date: { lte: new Date() } }, select: { id: true, updatedAt: true } }),
  ])
  const routes: { path: string; updated?: Date }[] = [
    ...['', '/products', '/capabilities', '/about', '/news', '/contact'].map(path => ({ path })),
    ...products.map(row => ({ path: '/products/' + row.id, updated: row.updatedAt })),
    ...news.map(row => ({ path: '/news/' + row.id, updated: row.updatedAt })),
  ]
  return routes.flatMap(({path,updated}) => {
    const languages = Object.fromEntries(routing.locales.map(lang => [lang,new URL('/' + lang + path,info.url).href]))
    return routing.locales.map(locale => ({ url: languages[locale], lastModified: updated, alternates: { languages } }))
  })
}
