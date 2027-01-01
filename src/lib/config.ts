import { cache } from 'react'
import { prisma } from './prisma'

export const PUBLIC_KEYS = [
  'title', 'companyName', 'description', 'siteUrl', 'logo', 'copyright', 'icp', 'profileUrl',
  'phone', 'email', 'wechat', 'wechatQr', 'contactAddress', 'theme_primary_color',
  'hero_about_bg', 'hero_contact_bg', 'hero_news_bg', 'hero_products_bg', 'hero_capabilities_bg',
  'home_factory_image', 'home_capability_image_1', 'home_capability_image_2', 'home_capability_image_3',
  'home_capability_image_4', 'about_intro_title', 'about_intro_desc_1', 'about_intro_desc_2',
  'home_factory_title', 'home_factory_desc', 'about_stat_source',
  ...[1, 2, 3, 4].flatMap(i => ['about_stat_' + i, 'about_stat_' + i + '_label']),
  'capItem1', 'capItem2', 'capItem3', 'capItem4', 'capDesc1', 'capDesc2', 'capDesc3', 'capDesc4',
]
export const PRIVATE_KEYS = [
  'storage_provider', 'oss_domain', 'oss_access_mode', 'oss_access_key_id', 'oss_access_key_secret', 'oss_region', 'oss_bucket',
  'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from', 'smtp_to',
]
export const SECRET_KEYS = new Set(['oss_access_key_secret', 'smtp_pass'])

export async function readSettings(admin = false): Promise<Record<string, string>> {
  const keys = admin ? [...PUBLIC_KEYS, ...PRIVATE_KEYS] : PUBLIC_KEYS
  const rows = await prisma.siteSetting.findMany({
    where: { key: { in: keys } }, select: { key: true, value: true },
  })
  return Object.fromEntries(rows.map(({ key, value }) => [key, SECRET_KEYS.has(key) && value ? '******' : value]))
}

// Request-scoped memoization keeps one coherent snapshot without serving stale edits.
export const getSiteConfig = cache(() => readSettings())
