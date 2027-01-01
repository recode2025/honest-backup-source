import { prisma } from './prisma'
import { requireValid } from './api'

export async function getOssConfig() {
  const rows = await prisma.siteSetting.findMany({ where: { OR: [{ key: { startsWith: 'oss_' } }, { key: 'storage_provider' }] } })
  const config = Object.fromEntries(rows.map(item => [item.key, item.value]))
  if (config.storage_provider === 'local') return null
  const param = (key: string) => config[key] || process.env[key.toUpperCase()]
  const accessKeyId = param('oss_access_key_id'), accessKeySecret = param('oss_access_key_secret')
  const bucket = param('oss_bucket'), region = param('oss_region')
  if (!accessKeyId || !accessKeySecret || !region || !bucket) {
    requireValid(config.storage_provider !== 'oss', '请先补全 OSS 配置', 422)
    return null
  }
  const domain = config.oss_domain || process.env.OSS_CUSTOM_DOMAIN || `https://${bucket}.${region}.aliyuncs.com`
  return {
    client: { accessKeyId, accessKeySecret, bucket, region, secure: true, endpoint: process.env.OSS_ENDPOINT },
    domain: domain.replace(/\/$/, ''), proxy: param('oss_access_mode') === 'proxy',
  }
}
