import { cache } from "react"
import { prisma } from "@/lib/prisma"
import { isMailbox, isMailHost } from "./mail-settings"
import { sections } from "./settings-fields"
import { isImageUrl, httpsOrigin } from "./media-policy"
import { RequestError } from "./request-policy"

type Settings = Record<string, string>
const groups = sections.flatMap(section => section.groups)
const fields = new Map(groups.flatMap(group => group.fields).map(field => [field.key, field]))
const listKeys = new Set(groups.flatMap(group => group.lists?.map(list => list.key) || []))
const settingKeys = [
  ...fields.keys(), ...listKeys, "baidu_push_token",
  // Public compatibility keys used by earlier installations.
  "siteTitle", "siteDescription", "contactEmail", "address", "footerDesc", "theme_primary_color",
]
export const isSecret = (key: string) => fields.get(key)?.kind === "password" || key === "baidu_push_token"
export const publicKeys = settingKeys.filter(key =>
  !isSecret(key) && !key.startsWith("smtp_") && !["storage_provider", "oss_bucket", "oss_region"].includes(key)
)
export const imageKeys = publicKeys.filter(key =>
  key === "wechatQr" || ["image", "banner"].includes(fields.get(key)?.kind || "")
)

export function parseSetting(key: string, input: unknown) {
  const invalid = () => new RequestError(400, "网站设置的名称或格式无效")
  if (!settingKeys.includes(key)) throw invalid()
  const raw = typeof input === "string" ? input :
    input && typeof input === "object" ? JSON.stringify(input) : null
  if (raw === null || raw.length > 100000 || raw.includes("\0")) throw invalid()
  if (!raw) return ""
  const spec = fields.get(key)
  if (spec?.options && !spec.options.some(option => option.value === raw)) throw invalid()
  if (listKeys.has(key)) {
    try {
      const list = JSON.parse(raw)
      if (!Array.isArray(list) || list.length > 200 || list.some(item => !item || typeof item !== "object" || Array.isArray(item))) throw invalid()
    } catch {
      throw invalid()
    }
  }
  if (imageKeys.includes(key) && !isImageUrl(raw)) throw invalid()
  if (key === "oss_domain" && !httpsOrigin(raw)) throw invalid()
  if (key === "siteUrl") {
    try {
      const url = new URL(raw)
      if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || url.origin !== raw.replace(/\/$/, "")) throw invalid()
    } catch {
      throw invalid()
    }
  }
  if (key === "oss_bucket" && !/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(raw)) throw invalid()
  if (key === "oss_region" && !/^oss-[a-z0-9-]{2,60}$/.test(raw)) throw invalid()
  if (key === "smtp_port" && (!/^\d{1,5}$/.test(raw) || Number(raw) < 1 || Number(raw) > 65535)) throw invalid()
  if (key === "smtp_host" && !isMailHost(raw)) throw new RequestError(400, "请填写正确的 SMTP 服务器地址")
  if ((spec?.kind === "email" || key === "contactEmail") && !isMailbox(raw)) {
    throw new RequestError(400, "请填写一个有效的邮箱地址")
  }
  if ((key.startsWith("smtp_") || isSecret(key)) && (raw.length > 1024 || /[\r\n]/.test(raw))) throw invalid()
  return raw
}

async function loadSettings(keys: string[]): Promise<Settings> {
  const entries = await prisma.siteSetting.findMany({
    where: { key: { in: keys } }, select: { key: true, value: true },
  })
  return Object.fromEntries(entries.map(({ key, value }) => [key, value && isSecret(key) ? "******" : value]))
}

export const getAdminConfig = () => loadSettings(settingKeys)

// Only select public values in the first place. Cache for one render.
export const getSiteConfig = cache(async (): Promise<Settings> => {
  if (!process.env.DATABASE_URL) return {}
  try {
    return await loadSettings(publicKeys)
  } catch {
    console.error("Failed to load public settings")
    return {}
  }
})
