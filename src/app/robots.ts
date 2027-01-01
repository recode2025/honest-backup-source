import type { MetadataRoute } from 'next'
import { siteInfo } from '@/lib/site'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const info = await siteInfo('zh')
  return { rules: { userAgent: '*', allow: ['/', '/api/assets/'], disallow: ['/manager', '/api/'] }, sitemap: new URL('/sitemap.xml', info.url).href }
}
