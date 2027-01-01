// Export a project-local PostgreSQL installation and its uploads, never the .env file.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { parseEnv } from 'node:util'

process.umask(0o077)
const settings = parseEnv(readFileSync('.env', 'utf8'))
const url = new URL(settings.DATABASE_URL)
if (!['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
    url.pathname !== '/honest_website') {
  throw new Error('仅支持本机的 honest_website 数据库，请检查当前项目的 .env。')
}

const uploads = resolve(settings.UPLOAD_DIR || '.local/uploads')
const target = resolve('.local/backups')
mkdirSync(target, { recursive: true })
const folder = mkdtempSync(join(target, 'honest-'))
const dump = join(folder, 'database.dump')
execFileSync('pg_dump', [
  '-Fc', '--no-owner', '--no-privileges', '--no-password',
  '--exclude-table-data="VerificationCode"', '--file', dump,
], {
  env: {
    PATH: process.env.PATH, PGDATABASE: 'honest_website',
    PGHOST: url.hostname === '[::1]' ? '::1' : url.hostname, PGPORT: url.port || '5432',
    PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
    PGCONNECT_TIMEOUT: '8',
  },
  stdio: 'inherit',
})
execFileSync('pg_restore', ['--list', dump], { stdio: ['ignore', 'ignore', 'inherit'] })
mkdirSync(uploads, { recursive: true })
const files = join(folder, 'uploads.tar.gz')
execFileSync('tar', ['-czf', files, '-C', uploads, '.'], {
  env: { PATH: process.env.PATH, COPYFILE_DISABLE: '1' }, stdio: 'inherit',
})
execFileSync('tar', ['-tzf', files], { stdio: ['ignore', 'ignore', 'inherit'] })
console.log(folder)
