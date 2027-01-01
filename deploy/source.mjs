import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { totalmem } from 'node:os'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'
import { localConfig } from './local-config.mjs'

const [action, target, webPort = '3000', dbPort = '5432', role = 'honest'] = process.argv.slice(2)
const run = (bin, args, options) => execFileSync(bin, args, { stdio: 'inherit', ...options })
const query = (client, sql) => run('psql', ['-XAtw', '-v', 'ON_ERROR_STOP=1', '-c', sql], {
  env: client, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8',
}).trim()

async function password() {
  const input = process.stdin
  const output = new Writable({ write(_chunk, _encoding, done) { done() } })
  const terminal = Boolean(input.isTTY)
  const prompt = createInterface({ input, output, terminal })
  if (terminal) process.stderr.write('请输入 PostgreSQL 用户 ' + role + ' 的密码（输入不显示）')
  try {
    for await (const line of prompt) return line
    return ''
  } finally {
    prompt.close()
    if (terminal) process.stderr.write('\n')
  }
}

async function init() {
  if (existsSync('.env')) throw new Error('已存在 .env，保留原配置。')
  if (!target || target.length > 253 || !target.split('.').every(label =>
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))) {
    throw new Error('请填写网站域名，例如 node deploy/source.mjs init www.example.com')
  }
  if (![webPort, dbPort].every(port => /^[1-9]\d{0,4}$/.test(port) && Number(port) <= 65535) || webPort === dbPort) {
    throw new Error('请填写两个不同的有效端口。')
  }
  if (!/^[a-z_][a-z0-9_-]{0,62}$/.test(role)) throw new Error('请使用小写字母、数字、下划线或短横线命名数据库用户。')
  const secret = await password()
  if (!secret) throw new Error('数据库密码不能为空。')
  const encoded = encodeURIComponent(secret).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16))
  const settings = {
    DATABASE_URL: `postgresql://${role}:${encoded}@127.0.0.1:${dbPort}/honest_website`,
    JWT_SECRET: randomBytes(32).toString('hex'),
    ADMIN_USERNAME: 'admin',
    ADMIN_PASSWORD: 'Hn9_' + randomBytes(18).toString('hex'),
    NEXT_PUBLIC_SITE_URL: 'https://' + target,
    SECURE_COOKIES: 'true',
    WEB_HOST: '127.0.0.1',
    PORT: webPort,
  }
  const { client } = localConfig(settings)
  if (query(client, `SELECT NOT r.rolsuper AND d.datdba = r.oid FROM pg_roles r, pg_database d
    WHERE r.rolname = current_user AND d.datname = current_database()`) !== 't') {
    throw new Error('请用专属的普通数据库用户，并将 honest_website 的所有者设为该用户。')
  }
  writeFileSync('.env', Object.entries(settings).map(([key, value]) => key + '=' + value + '\n').join(''),
    { mode: 0o600, flag: 'wx' })
  console.log('数据库连接正常。配置已写入 .env，权限为 600。新站运行 install，迁移旧站运行 restore。')
}

function publicTables(client) {
  const names = query(client, "SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public'")
  return new Set(names.split('\n').filter(Boolean))
}

function verifyDatabase(client, tables = publicTables(client)) {
  const database = `${client.PGHOST}:${client.PGPORT}/${client.PGDATABASE}`
  if (!tables.size) {
    throw new Error(`${database} 的 public 下没有表。已安装依赖的新站运行 node deploy/source.mjs init-db。迁移旧站请用 restore 恢复备份。`)
  }
  const required = [
    'SiteSetting', 'NavbarItem', 'HeroSlide', 'Product', 'Category', 'News', 'MediaAsset',
    'User', 'Inquiry', 'InquiryAttachment', 'OperationLog', 'PageView', 'VerificationCode',
  ]
  const missing = required.filter(name => !tables.has(name))
  if (missing.length) {
    throw new Error(`${database} 的 public 下已有表，但缺少 ${missing.join('、')}。请核对 .env 并运行 ./node_modules/.bin/prisma migrate status，保留现有数据。`)
  }
  if (query(client, `SELECT EXISTS (SELECT 1 FROM public."SiteSetting")
    AND EXISTS (SELECT 1 FROM public."User" WHERE role = 'ADMIN')`) !== 't') {
    throw new Error(`${database} 缺少网站设置或管理员。请先核对数据来源，参阅 deploy/SOURCE.md 第 4 步。`)
  }
}

function initDatabase({ client, settings }) {
  const tables = publicTables(client)
  if (tables.size) {
    verifyDatabase(client, tables)
    console.log('数据库已有业务表、网站设置和管理员，跳过初始化，保留原数据。')
    return
  }
  if (!existsSync('node_modules/.bin/prisma') || !existsSync('node_modules/.bin/ts-node')) {
    throw new Error('缺少 Prisma 或 ts-node。新站尚未安装依赖时，请运行 node deploy/source.mjs install。')
  }
  if (!settings.ADMIN_PASSWORD || settings.ADMIN_PASSWORD.length < 12) {
    throw new Error('请先在 .env 中为新站设置至少 12 位的 ADMIN_PASSWORD。')
  }
  run('npm', ['run', 'db:deploy'], { env: { ...process.env, ...settings } })
  verifyDatabase(client)
}

function readBackup(uploads) {
  if (!target) throw new Error('请指定含有 database.dump 和 uploads.tar.gz 的备份目录。')
  if (existsSync(uploads) && readdirSync(uploads).length) throw new Error('上传目录非空，已停止恢复。')
  const dump = resolve(target, 'database.dump')
  const files = resolve(target, 'uploads.tar.gz')
  run('pg_restore', ['--list', dump], { stdio: ['ignore', 'ignore', 'inherit'] })
  run('tar', ['-tzf', files], { stdio: ['ignore', 'ignore', 'inherit'] })
  return { dump, files }
}

function restore({ client, uploads }, { dump, files }) {
  mkdirSync(dirname(uploads), { mode: 0o700, recursive: true })
  const temp = mkdtempSync(join(dirname(uploads), '.restore-'))
  try {
    run('tar', ['--no-same-owner', '-xzf', files, '-C', temp])
    run('pg_restore', ['--no-password', '--no-owner', '--no-privileges', '--single-transaction',
      '--exit-on-error', '-d', client.PGDATABASE, dump], { env: client })
    renameSync(temp, uploads)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

async function build() {
  const memory = Math.min(totalmem(), process.constrainedMemory?.() || Infinity)
  const small = process.env.HONEST_LOW_MEMORY === '1' || memory <= 2 * 1024 ** 3
  if (!existsSync('node_modules/.bin/next') || !existsSync('node_modules/.bin/prisma')) {
    throw new Error('构建依赖不完整。请先运行 npm ci --include=dev，再执行 node deploy/source.mjs build。')
  }

  if (small) {
    console.log('使用低内存构建，编译和类型检查分开运行。')
    run('./node_modules/.bin/prisma', ['generate'])
  }
  const start = Date.now()
  const child = small
    ? spawn('./node_modules/.bin/next', ['build', '--webpack'], {
        stdio: 'inherit',
        env: {
          ...process.env,
          HONEST_LOW_MEMORY: '1',
          RAYON_NUM_THREADS: '1',
          NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --max-old-space-size=640').trim(),
        },
      })
    : spawn('npm', ['run', 'build'], { stdio: 'inherit' })
  const progress = setInterval(() => {
    console.log(`构建进程 ${child.pid} 尚未退出，已等待 ${Math.round((Date.now() - start) / 1000)} 秒。`)
  }, 30000)
  try {
    const [code, signal] = await once(child, 'exit')
    if (code !== 0) {
      throw new Error(`构建中断（${signal || code}）。处理报错后用 node deploy/source.mjs build 重试，无需重新建库。`)
    }
  } finally {
    clearInterval(progress)
  }
  if (small) run(process.execPath, ['scripts/prepare-standalone.mjs'])
  if (action === 'build') console.log('本次只编译了网站。尚未建表的新站请先运行 node deploy/source.mjs init-db。')
  console.log('构建完成。运行 npm start 或启动网站服务，再执行 node deploy/source.mjs check。')
}

async function checkPage(url) {
  // systemd may report the process as active before it starts accepting connections.
  for (let attempt = 0; ; attempt++) {
    let response
    try {
      response = await fetch(url, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000) })
    } catch (error) {
      if (error.cause?.code !== 'ECONNREFUSED' || attempt >= 19) {
        throw new Error(`无法访问 ${url}（${error.cause?.code || error.name}），请检查网站进程和端口。`)
      }
      await delay(500)
      continue
    }
    if (!response.ok) {
      throw new Error(`${url} 返回 HTTP ${response.status}。请检查网站日志和运行进程使用的 .env。`)
    }
    console.log(`✓ ${url} HTTP ${response.status}`)
    return
  }
}

async function main() {
  if (!['init', 'install', 'init-db', 'update', 'restore', 'build', 'check'].includes(action)) {
    throw new Error('可用命令有 init 域名 [网站端口] [数据库端口] [数据库用户]、install、init-db、restore 备份目录、update、build 和 check。')
  }
  if (['.env.local', '.env.production', '.env.production.local'].some(existsSync)) {
    throw new Error('检测到额外的环境配置。请先检查并统一使用项目根目录的 .env。')
  }
  if (action === 'init') return init()
  if (!existsSync('.env')) throw new Error('请先运行 node deploy/source.mjs init 你的域名')
  const config = localConfig()
  const { settings, client } = config
  if (Object.keys(settings).some(key => process.env[key] !== undefined && process.env[key] !== settings[key])) {
    throw new Error('当前进程的环境变量与 .env 不一致，请先移除重复设置。')
  }
  // Build retries never reinstall dependencies, migrate, seed or restore data.
  if (action === 'build') return build()
  const schema = new URL(settings.DATABASE_URL).searchParams.get('schema')
  if (schema !== null && schema !== 'public') throw new Error('源码部署仅支持 public 架构，请核对 .env 中的 DATABASE_URL。')
  if (action === 'init-db') return initDatabase(config)
  if (action === 'check') {
    verifyDatabase(client)
    const address = 'http://127.0.0.1:' + (settings.PORT || '3000')
    for (const path of ['/api/config', '/zh', '/manager/login']) await checkPage(address + path)
    run(process.execPath, ['scripts/verify-apis.mjs'], { env: { ...process.env, BASE_URL: address } })
    console.log(query(client, `SELECT '分类', count(*) FROM "Category" UNION ALL SELECT '产品', count(*) FROM "Product"
      UNION ALL SELECT '图片', count(*) FROM "MediaAsset" UNION ALL SELECT '管理员', count(*) FROM "User" WHERE role = 'ADMIN'`))
    return
  }
  if (action === 'update') {
    if (query(client, `SELECT to_regclass('public._prisma_migrations') IS NOT NULL`) !== 't') {
      throw new Error('缺少迁移历史，请检查目标数据库。')
    }
    run(process.execPath, ['deploy/export-local.mjs'])
  } else if (publicTables(client).size) {
    throw new Error('目标数据库已有表，已停止。构建中断请用 build 重试，已有站点升级请用 update。')
  }
  const backup = action === 'restore' ? readBackup(config.uploads) : null
  run('npm', ['ci', '--include=dev'])
  if (backup) restore(config, backup)
  if (action === 'install') {
    initDatabase(config)
  } else {
    run('./node_modules/.bin/prisma', ['migrate', 'deploy'])
  }
  return build()
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
