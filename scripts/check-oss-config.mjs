import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()
try {
  const keys = ['oss_access_key_id', 'oss_access_key_secret', 'oss_region', 'oss_bucket']
  const rows = process.env.DATABASE_URL ? await db.siteSetting.findMany({
    where: { key: { in: [...keys, 'storage_provider'] } }, select: { key: true, value: true },
  }) : []
  const settings = Object.fromEntries(rows.map(row => [row.key, row.value]))
  const configured = keys.every(key => settings[key]) || keys.every(key => process.env[key.toUpperCase()])
  if (settings.storage_provider === 'local' || (!configured && settings.storage_provider !== 'oss')) {
    console.log('当前使用本地存储。')
  } else if (configured) {
    console.log('OSS 必填项已配置。未连接或写入存储桶。')
  } else {
    console.error('已选择 OSS，配置不完整。')
    process.exitCode = 1
  }
} catch {
  console.error('无法读取存储配置，请检查数据库连接。')
  process.exitCode = 1
} finally {
  await db.$disconnect()
}
