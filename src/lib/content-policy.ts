import { z } from "zod"
import { isImageUrl } from "./media-policy"
import { readJsonObject, RequestError } from "./request-policy"

const text = (length: number) => z.string().max(length).refine(s => !s.includes("\0"))
const localized = (length: number) => z.union([
  text(length),
  z.strictObject({ zh: text(length).optional(), en: text(length).optional(), ja: text(length).optional() }),
])
const title = localized(500).refine(value =>
  typeof value === "string" ? Boolean(value.trim()) : Object.values(value).some(s => s?.trim())
)
const body = localized(200_000)
const id = z.int32().positive()
const position = z.int32().nonnegative()
const image = z.string().refine(isImageUrl)
const common = {
  image: z.union([image, z.literal(""), z.null()]).optional(),
  summary: localized(10_000).optional(),
}

// Never accept relation objects, nested writes or database operator objects
// from the editor. Prisma receives only the scalar values produced here.
export const productFields = z.strictObject({
  ...common,
  name: title,
  categoryId: id.nullable().optional(),
  category: text(200).optional(),
  status: z.enum(["active", "draft"]).optional(),
  images: z.array(image).max(64).optional(),
  price: z.union([z.number().nonnegative(), z.string().regex(/^\d{1,18}(\.\d{1,6})?$/)]).nullable().optional(),
  description: body.optional(),
  order: position.optional(),
  specs: z.array(z.strictObject({ key: text(500), value: text(2000) })).max(200).optional(),
  features: z.array(text(2000)).max(200).optional(),
})

export const articleFields = z.strictObject({
  ...common,
  title,
  content: body.optional(),
  author: text(200).optional(),
  status: z.enum(["published", "draft"]).optional(),
  date: text(40).refine(value => Number.isFinite(Date.parse(value))).transform(value => new Date(value)).optional(),
})

export const categoryFields = z.strictObject({
  name: title, description: body.optional(),
  slug: z.string().trim().min(1).max(200).regex(/^[\p{L}\p{N}_-]+$/u),
  parentId: id.nullable().optional(), order: position.optional(),
})

const updates = <T extends z.ZodType<{ id: number }>>(item: T) => z.strictObject({
  updates: z.array(item).min(1).max(5000)
    .refine(rows => new Set(rows.map(row => row.id)).size === rows.length),
})
export const productOrder = updates(z.strictObject({ id, order: position }))
export const categoryOrder = updates(z.strictObject({ id, sort: position, parentId: id.nullable() }))

export function checkParents(categories: { id: number; parentId: number | null }[],
  changes: { id: number; parentId: number | null }[]) {
  const parents = new Map(categories.map(row => [row.id, row.parentId]))
  for (const change of changes) {
    if (!parents.has(change.id)) throw new RequestError(400, "分类不存在")
    parents.set(change.id, change.parentId)
  }
  for (const parent of parents.values()) {
    if (parent !== null && parents.get(parent) !== null) throw new RequestError(400, "请选择有效的一级分类")
  }
}

export async function contentInput<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  const input = await readJsonObject(request, 1024 * 1024)
  const result = schema.safeParse(input)
  if (!result.success || !Object.keys(input).length) throw new RequestError(400, "请检查栏目、内容、图片地址或排序格式")
  return result.data
}
