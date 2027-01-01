import { z } from 'zod'
import { prisma } from './prisma'
import { input, requireValid } from './api'
import { validLink } from './links'

export const id = z.number().int().positive().max(2147483647)
export const order = z.number().int().min(-1000000).max(1000000)
const text = (limit: number) => z.string().trim().max(limit)
export const translated = (limit: number) => z.object({ zh: text(limit), en: text(limit).default(''), ja: text(limit).default('') })
export const heading = translated(200).refine(value => value.zh.length > 0, '请填写中文名称')
const small = translated(1600)
const long = translated(100000)
export const url = text(1200).refine(validLink, '请使用站内路径或完整网址')
const picture = url.or(z.literal('')).nullish()
const custom = z.union([text(500), translated(500)])
export const reorder = z.object({ updates: z.array(z.object({ id, order })).min(1).max(1000) })

const product = z.object({
  name: heading, categoryId: id, status: z.enum(['active', 'inactive', 'draft']),
  images: z.array(url).max(15), order, price: z.number().min(0).max(1e10).nullish(),
  summary: small.nullish(), description: long.nullish(),
  features: z.array(custom).max(50).nullish(), specs: z.array(z.object({ key: custom, value: custom })).max(80).nullish(),
})

export async function productData(request: Request) {
  const record = await input(request, product)
  const group = await prisma.category.findUnique({ where: { id: record.categoryId }, select: { slug: true } })
  requireValid(group, '请先选择现有产品分类')
  const images = [...new Set(record.images)]
  requireValid(images.length || record.status !== 'active', '请添加产品图片后再上架')
  return { ...record, category: group.slug, images, image: images[0] || null, price: record.price ?? null,
    summary: record.summary || {}, description: record.description || {}, features: record.features || [], specs: record.specs || [] }
}

const category = z.object({
  name: heading, slug: text(90).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), image: picture, description: small.nullish(), order, parentId: id.nullish(),
})
export async function categoryData(request: Request, currentId?: number) {
  const data = await input(request, category)
  if (data.parentId) {
    const parent = await prisma.category.findUnique({ where: { id: data.parentId } })
    requireValid(parent && !parent.parentId && parent.id !== currentId, '仅支持两级分类，请选择其他一级分类')
    if (currentId) requireValid(!await prisma.category.count({ where: { parentId: currentId } }), '请先移出全部子分类')
  }
  return { ...data, parentId: data.parentId || null, image: data.image || null, description: data.description || {} }
}

const article = z.object({
  title: heading, summary: small.nullish(), content: long, image: picture, author: text(80).default('HONEST'),
  date: z.iso.date(), status: z.enum(['draft', 'published']),
})
export async function newsData(request: Request) {
  const data = await input(request, article)
  requireValid(data.status !== 'published' || data.content.zh, '请填写正文后再发布')
  return { ...data, image: data.image || null, summary: data.summary || {}, date: new Date(data.date + 'T00:00:00Z') }
}
