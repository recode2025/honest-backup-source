import { lstat } from "node:fs/promises"
import path from "node:path"
import { prisma } from "./prisma"
import { uploadDirectory } from "./local-storage"
import { imageMimes, validDrawingName } from "./upload-policy"

export async function linkedToInquiry(filename: string) {
  return Boolean(await prisma.inquiry.findFirst({
    where: { drawingUrl: { contains: "/uploads/" + filename } },
    select: { id: true },
  }))
}

// Next can serve files present at startup straight from public/. Apply this
// guard in the proxy as well as at the dynamic read boundary.
export async function isPublicUpload(name: string) {
  const extension = name.split(".").pop()?.toLowerCase()
  if (!/^\d+_[a-zA-Z0-9_.-]{1,220}$/.test(name) || !extension || !Object.hasOwn(imageMimes, extension)) return false
  const file = path.join(uploadDirectory, name)
  const stat = await lstat(file).catch(() => null)
  if (!stat?.isFile()) return false
  // New images and drawings never share a directory. Old local installations
  // mixed them. Check only existing legacy files, and fail closed offline.
  if (validDrawingName(name)) return true
  if (!process.env.DATABASE_URL) return false
  try {
    if (await linkedToInquiry(name)) return false
    // Old visitor uploads used a timestamp and a base-36 suffix. Deleting an
    // inquiry must not make such a file public. Require a website reference.
    if (!/^\d{12,16}_[a-z0-9]+\.[a-z0-9]+$/.test(name)) return true
    const url = "/uploads/" + name
    const [result] = await prisma.$queryRaw<{ published: boolean }[]>`
      SELECT EXISTS (
        SELECT 1 FROM "Product" WHERE "image" = ${url} OR ${url} = ANY ("images")
          OR strpos("description"::text, ${url}) > 0
        UNION ALL SELECT 1 FROM "News" WHERE "image" = ${url} OR strpos("content"::text, ${url}) > 0
        UNION ALL SELECT 1 FROM "SiteSetting" WHERE "value" = ${url}
      ) AS published`
    return result.published
  } catch {
    return false
  }
}
