import { defaultIcon } from '../src/lib/nav-icons'
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { statSync } from 'node:fs'
import { join } from 'node:path'
import media from '../data/media.json'
import { catalogue, groups, tr } from './catalog'
import { nav, news, settings, slides } from './content'

const db = new PrismaClient()
const copy = {
  machining: tr('请提供二维图纸或三维模型，标明材料、关键尺寸、公差、表面处理和所需数量。', 'Send a drawing or model with material, critical dimensions, tolerances, surface finish and quantity.', '図面またはモデルに材質、重要寸法、公差、表面処理、必要数をお書き添えください。'),
  automation: tr('请说明产品尺寸、装配步骤、目标节拍及需要检测的项目。', 'Please include part dimensions, assembly steps, target cycle time and inspection requirements.', '部品寸法、組立手順、目標タクト、検査項目をお知らせください。'),
  electrical: tr('询价时请附电气图和元件清单，并说明安装环境及柜体尺寸。', 'Please include the electrical diagram, component list, installation environment and enclosure dimensions.', '電気図面と部品表を添えて、設置環境と筐体寸法をお知らせください。'),
  structures: tr('请提供结构图，并注明所需材料、板厚、表面处理和装配要求。', 'Please include the fabrication drawing, material, thickness, finish and assembly requirements.', '構造図に材質、板厚、表面処理、組立条件をご記入ください。'),
}

async function seed() {
  const urls = new Set(media.map(entry => entry.url))
  for (const asset of media) {
    if (statSync(join('public', asset.url)).size !== asset.size) throw new Error('Media mismatch ' + asset.url)
  }
  for (const url of [...catalogue.flatMap(p => p.images), ...groups.map(g => g.image), ...slides.map(s => s.image), ...news.map(n => n.image)]) {
    if (!urls.has(url)) throw new Error('Missing media asset ' + url)
  }
  if (new Set(catalogue.map(p => p.slug)).size !== catalogue.length) throw new Error('Duplicate product slug')
  const password = process.env.ADMIN_PASSWORD
  const username = process.env.ADMIN_USERNAME?.trim() || 'admin'
  const adminHash = password && password.length >= 12 ? await bcrypt.hash(password, 12) : null

  await db.$transaction(async tx => {
    if (!(await tx.user.count({ where: { role: 'ADMIN' } }))) {
      if (!adminHash) throw new Error('Set ADMIN_PASSWORD to a unique password of at least 12 characters before seeding.')
      await tx.user.create({ data: { username, password: adminHash, role: 'ADMIN' } })
    }
    // Re-running the import keeps existing account credentials, site copy and edited catalogue entries.
    if (!(await tx.navbarItem.count())) {
      await tx.navbarItem.createMany({ data: nav.map(([href, label], order) => ({ href, label, order, icon: defaultIcon[href] })) })
    }
    for (const [href, icon] of Object.entries(defaultIcon)) {
      await tx.navbarItem.updateMany({ where: { href, icon: null }, data: { icon } })
    }
    for (const [key, value] of Object.entries(settings)) {
      await tx.siteSetting.upsert({
        where: { key }, update: {}, create: { key, value: typeof value === 'string' ? value : JSON.stringify(value) },
      })
    }
    const ids = new Map<string, number>()
    for (const [order, { parent, ...group }] of groups.entries()) {
      if (parent && !ids.has(parent)) throw new Error('Missing parent ' + parent)
      const row = await tx.category.upsert({ where: { slug: group.slug }, update: {},
        create: { ...group, order, parentId: parent ? ids.get(parent) : null } })
      ids.set(group.slug, row.id)
    }
    for (const [order, p] of catalogue.entries()) {
      const group = groups.find(group => group.slug === p.category)
      if (!group) throw new Error('Unknown category ' + p.category)
      const section = group.parent || group.slug
      await tx.product.upsert({
        where: { slug: p.slug }, update: {},
        create: {
          slug: p.slug, name: p.name, category: p.category, categoryId: ids.get(p.category),
          image: p.images[0], images: p.images, status: 'active', order,
          summary: p.summary, description: p.details || copy[section as keyof typeof copy],
        },
      })
    }
    for (const article of news) {
      await tx.news.upsert({ where: { slug: article.slug }, update: {},
        create: { ...article, date: new Date(article.date + 'T04:00:00Z'), author: 'HONEST', status: 'published' } })
    }
    for (const [order, slide] of slides.entries()) {
      await tx.heroSlide.upsert({ where: { slug: slide.slug }, update: {}, create: { ...slide, order } })
    }
    await tx.mediaAsset.createMany({ data: media, skipDuplicates: true })
  }, { timeout: 30000 })
  const [categories, products, assets, articles, heroSlides, admins] = await Promise.all([
    db.category.count(), db.product.count(), db.mediaAsset.count(), db.news.count(),
    db.heroSlide.count(), db.user.count({ where: { role: 'ADMIN' } }),
  ])
  console.info({ categories, products, assets, articles, heroSlides, admins })
}

seed().catch(error => { console.error(error); process.exitCode = 1 }).finally(() => db.$disconnect())
