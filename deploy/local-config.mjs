import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'

export function localConfig(settings = parseEnv(readFileSync('.env', 'utf8'))) {
  const url = URL.parse(settings.DATABASE_URL)
  if (!url || !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      url.pathname !== '/honest_website') {
    throw new Error('仅支持本机的 honest_website 数据库，请检查当前项目的 .env。')
  }

  return {
    settings,
    uploads: resolve(settings.UPLOAD_DIR || '.local/uploads'),
    client: {
      PATH: process.env.PATH, PGDATABASE: 'honest_website',
      PGHOST: url.hostname === '[::1]' ? '::1' : url.hostname, PGPORT: url.port || '5432',
      PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
      PGCONNECT_TIMEOUT: '8',
    },
  }
}
