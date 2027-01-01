import { cache } from 'react'
import type { Metadata } from 'next'
import { prisma } from './prisma'
import { getSiteConfig } from './config'
import { getLocalizedContent as local } from '@/utils/locale'
import { routing } from '@/i18n/routing'
import { getTranslations } from 'next-intl/server'

export type LocalePage = { params: Promise<{ locale: string }> }
export type DetailPage = { params: Promise<{ locale: string; id: string }> }
export type CategoryView = { id: number; slug: string; parentId: number | null; name: string; image: string; description: string }
export type ProductView = { id: number; name: string; categoryId: number | null; categoryName: string; image: string; summary: string }
export type StoryView = { id: number; title: string; summary: string; image: string; date: string }
export type MenuLink = { label: string; href: string; icon?: string | null }

export const siteInfo = cache(async (locale: string) => {
  const config = await getSiteConfig()
  const value = (key: string) => local(config[key], locale)
  return {
    brand: value('title') || 'HONEST', company: value('companyName') || 'Honest Industries Inc.',
    description: value('description'), phone: config.phone, email: config.email, address: value('contactAddress'),
    logo: config.logo || '/media/logo.webp', wechat: config.wechat, wechatQr: config.wechatQr,
    copyright: value('copyright'), icp: config.icp, profileUrl: config.profileUrl,
    url: process.env.NEXT_PUBLIC_SITE_URL || config.siteUrl || 'https://www.honest.ln.cn',
    accent: /^#[0-9a-f]{6}$/i.test(config.theme_primary_color) ? config.theme_primary_color : '#0071e3',
  }
})
export type SiteInfo = Awaited<ReturnType<typeof siteInfo>>

export const menuLinks = cache(async (locale: string): Promise<MenuLink[]> => {
  const rows = await prisma.navbarItem.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] })
  return rows.filter(row => /^(\/(?!\/)|https?:\/\/)/.test(row.href)).map(row => ({
    label: local(row.label, locale), href: row.href, icon: row.icon,
  }))
})

export async function heroSlides(locale: string) {
  const slides = await prisma.heroSlide.findMany({ where: { enabled: true }, orderBy: [{ order: 'asc' }, { id: 'asc' }] })
  return slides.map(s => ({
    id: s.id, eyebrow: s.eyebrow, title: local(s.title, locale), description: local(s.description, locale),
    image: s.image, action: local(s.action, locale), href: s.href,
  }))
}
export type Slide = Awaited<ReturnType<typeof heroSlides>>[number]

export const categories = cache(async (locale: string): Promise<CategoryView[]> => {
  const rows = await prisma.category.findMany({ orderBy: [{ order: 'asc' }, { id: 'asc' }] })
  return rows.map(c => ({
    id: c.id, slug: c.slug, parentId: c.parentId, name: local(c.name, locale),
    description: local(c.description, locale), image: c.image || '',
  }))
})

const productFields = {
  id: true, name: true, categoryId: true, image: true, summary: true, categoryRel: { select: { name: true } },
} as const
const productOrder = [{ order: 'asc' as const }, { id: 'asc' as const }]
function displayProduct(p: { id: number; name: unknown; categoryId: number | null; image: string | null; summary: unknown; categoryRel: { name: unknown } | null }, locale: string): ProductView {
  return {
    id: p.id, categoryId: p.categoryId, name: local(p.name, locale), summary: local(p.summary, locale),
    categoryName: local(p.categoryRel?.name, locale), image: p.image || '',
  }
}
export const products = cache(async (locale: string, take?: number): Promise<ProductView[]> => {
  const rows = await prisma.product.findMany({
    where: { status: 'active' }, select: productFields, orderBy: productOrder, take,
  })
  return rows.map(p => displayProduct(p, locale))
})
export async function relatedProducts(locale: string, product: ProductView) {
  const rows = await prisma.product.findMany({
    where: { status: 'active', categoryId: product.categoryId, id: { not: product.id } },
    select: productFields, orderBy: productOrder, take: 4,
  })
  return rows.map(row => displayProduct(row,locale))
}
export const productById = cache(async (locale: string, id: string) => {
  if (!/^[1-9]\d{0,8}$/.test(id)) return null
  const row = await prisma.product.findUnique({
    where: { id: Number(id), status: 'active' },
    select: { ...productFields, images: true, description: true, features: true, specs: true, categoryRel: { select: { name: true, slug: true } } },
  })
  if (!row) return null
  const images = Array.from(new Set([row.image, ...row.images].filter((url): url is string => !!url)))
  const specs = Array.isArray(row.specs) ? row.specs.flatMap(s => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return []
    const key = local(s.key, locale)
    const value = local(s.value, locale)
    return key && value ? [{ key, value }] : []
  }) : []
  const features = Array.isArray(row.features) ? row.features.map(s => local(s, locale)).filter(Boolean) : []
  return { ...displayProduct(row, locale), images, specs, features, description: local(row.description, locale), slug: row.categoryRel?.slug }
})

const newsFields = { id: true, title: true, summary: true, date: true, image: true } as const
function formatStory(row: { id: number; title: unknown; summary: unknown; date: Date; image: string | null }, locale: string): StoryView {
  return {
    id: row.id, title: local(row.title, locale), summary: local(row.summary, locale),
    image: row.image || '', date: row.date.toISOString().slice(0, 10),
  }
}
export const stories = cache(async (locale: string, take?: number) => {
  const rows = await prisma.news.findMany({
    where: { status: 'published', date: { lte: new Date() } }, select: newsFields, take,
    orderBy: [{ date: 'desc' }, { id: 'asc' }],
  })
  return rows.map(row => formatStory(row, locale))
})
export const storyById = cache(async (locale: string, id: string) => {
  if (!/^[1-9]\d{0,8}$/.test(id)) return null
  const story = await prisma.news.findFirst({
    where: { id: Number(id), status: 'published', date: { lte: new Date() } },
  })
  if (!story) return null
  return { ...formatStory(story, locale), content: local(story.content, locale), author: story.author }
})

export async function pageMeta(locale: string, path: string, name: string, description?: string, image?: string): Promise<Metadata> {
  const info = await siteInfo(locale)
  const title = path ? name + ' | ' + info.brand : info.company
  const canonical = '/' + locale + path
  const languages = Object.fromEntries(routing.locales.map(lang => [lang, '/' + lang + path]))
  return {
    metadataBase: new URL(info.url), title, description: description || info.description,
    alternates: { canonical, languages },
    openGraph: { siteName: info.brand, title, locale, url: canonical, type: 'website',
      description: description || info.description, images: [image || '/media/photo-9571.webp'] },
  }
}

export function sectionMeta(section: string) {
  return async ({ params }: LocalePage) => {
    const { locale } = await params
    const [t, config] = await Promise.all([getTranslations({ locale, namespace: 'Site' }), getSiteConfig()])
    return pageMeta(locale, '/' + section, t(section), t(section + 'Intro'), config['hero_' + section + '_bg'])
  }
}
