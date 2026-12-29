import { cache } from "react"
import { prisma } from "@/lib/prisma"
import { excerpt, textOf } from "@/components/catalog-content"
import type { Category, News, Product } from "@prisma/client"
import zh from "../../messages/zh.json"
import en from "../../messages/en.json"
import ja from "../../messages/ja.json"

type ListedProduct = Product & { categoryRel: Category | null }

// A read-only catalog for checkouts without a database. Never fill a connected
// store's empty categories or replace unpublished records with examples.
const date = new Date("2024-01-01T00:00:00Z")
const languages = (zh: string, en: string, ja: string) => ({ zh, en, ja })
const categories: Category[] = [
  languages("精密结构件", "Structural components", "精密構造部品"),
  languages("传动部件", "Transmission", "動力伝達部品"),
  languages("光学零件", "Optics", "光学部品"),
].map((name, i) => ({
  name, id: i + 1, order: i, slug: ["structure", "drive", "optics"][i],
  parentId: null, description: null, createdAt: date, updatedAt: date,
}))
const products: ListedProduct[] = [
  {
    model: "flange", categoryId: 1,
    name: languages("精密法兰壳体", "Precision flange housing", "精密フランジハウジング"),
    summary: languages("一体加工的铝合金壳体，适用于自动化设备的精密定位与装配。", "A one-piece aluminum housing for locating and assembling automation equipment.", "自動化装置の位置決めと組み立てに用いるアルミ合金製の一体型ハウジング。"),
  },
  {
    model: "gear", categoryId: 2,
    name: languages("斜齿传动齿轮", "Helical drive gear", "はすば歯車"),
    summary: languages("螺旋齿面逐渐啮合，适用于需要平稳传动的精密减速机构。", "Progressive tooth engagement for smooth motion in reduction drives.", "歯面が徐々にかみ合い、精密減速機の動力を滑らかに伝達します。"),
  },
  {
    model: "lens", categoryId: 3,
    name: languages("光学镜头转接环", "Optical lens adapter", "レンズマウントアダプター"),
    summary: languages("阳极氧化铝合金转接环，为工业相机与镜头提供稳定的安装基准。", "An anodized aluminum interface between an industrial camera and its lens.", "産業用カメラとレンズを固定するアルマイト処理済みのアダプター。"),
  },
  {
    model: "manifold", categoryId: 1,
    name: languages("铝合金集成阀块", "Aluminum manifold", "アルミ製マニホールド"),
    summary: languages("多面加工的安装孔与流道，将多个液压接口集成在同一基体中。", "Machined channels and ports integrate multiple fluid connections in a single block.", "複数の流路と接続口を一つのブロックに集約しています。"),
  },
].map(({ model, categoryId, name, summary }, i) => ({
  id: i + 1, categoryId, category: categories[categoryId - 1].slug,
  categoryRel: categories[categoryId - 1], name, summary, description: null,
  order: i, image: "/images/" + model + ".webp", images: [], status: "active",
  price: null, specs: null, features: null, updatedAt: date, createdAt: date,
}))

const articles: News[] = (["n1", "n2", "n3"] as const).map((key, i) => {
  const { date, title, summary } = zh.News.items[key]
  const english = en.News.items[key]
  const japanese = ja.News.items[key]
  return {
    id: i + 1, author: "HONEST", date: new Date(date), updatedAt: new Date(date), createdAt: new Date(date),
    status: "published", title: languages(title, english.title, japanese.title),
    summary: languages(summary, english.summary, japanese.summary), content: null,
    image: ["/images/impeller.webp", "/images/workshop.webp", "/images/flange.webp"][i],
  }
})

export const getCategories = cache(async (): Promise<Category[]> => {
  if (!process.env.DATABASE_URL) return categories
  return prisma.category.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] })
})

export const getProducts = cache(async (take?: number): Promise<ListedProduct[]> => {
  if (!process.env.DATABASE_URL) return products.slice(0, take)
  return prisma.product.findMany({
    take, where: { status: "active" }, include: { categoryRel: true },
    orderBy: [{ order: "asc" }, { id: "asc" }],
  })
})

export const getProduct = cache(async (id: number): Promise<ListedProduct | null> => {
  if (!process.env.DATABASE_URL) return products.find(item => item.id === id) ?? null
  return prisma.product.findFirst({ where: { id, status: "active" }, include: { categoryRel: true } })
})

export function getProductNames(ids?: number[]) {
  if (!process.env.DATABASE_URL) return products.filter(item => !ids || ids.includes(item.id))
  return prisma.product.findMany({
    where: { id: ids ? { in: ids } : undefined, status: "active" },
    orderBy: [{ order: "asc" }, { id: "asc" }], select: { id: true, name: true, image: true },
  })
}

export const getNews = cache(async (): Promise<News[]> => {
  if (!process.env.DATABASE_URL) return articles
  return prisma.news.findMany({ where: { status: "published" }, orderBy: [{ date: "desc" }, { id: "desc" }] })
})

export async function getArticleHeadlines() {
  if (!process.env.DATABASE_URL) return articles
  return prisma.news.findMany({
    where: { status: "published" }, orderBy: [{ date: "desc" }, { id: "desc" }],
    select: { id: true, title: true },
  })
}

export const getArticle = cache(async (id: number): Promise<News | null> => {
  if (!process.env.DATABASE_URL) return articles.find(item => item.id === id) ?? null
  return prisma.news.findFirst({ where: { id, status: "published" } })
})

// Only load this lightweight index when the visitor opens search. A public
// search must never include drafts, even in an administrator's browser.
export async function searchIndex(locale: string) {
  const [items, posts] = process.env.DATABASE_URL ? await Promise.all([
    prisma.product.findMany({
      where: { status: "active" }, orderBy: [{ order: "asc" }, { id: "asc" }],
      select: { id: true, name: true, summary: true, category: true, categoryRel: { select: { name: true } } },
    }),
    prisma.news.findMany({
      where: { status: "published" }, orderBy: { date: "desc" },
      select: { id: true, title: true, summary: true },
    }),
  ]) : [products, articles]
  return {
    products: items.map(item => ({
      id: item.id, title: textOf(item.name, locale),
      summary: excerpt(textOf(item.summary, locale)),
      category: textOf(item.categoryRel?.name, locale) || (item.category === "Uncategorized" ? "" : item.category),
    })),
    news: posts.map(item => ({
      id: item.id, title: textOf(item.title, locale), summary: excerpt(textOf(item.summary, locale)),
    })),
  }
}
