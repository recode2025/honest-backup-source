import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { parseEnv } from 'node:util'

const directory = resolve('.local/postgres')
const port = '55432'
const username = 'honest'
const database = 'honest_website'
const action = process.argv[2] || 'start'
if (!['start', 'stop', 'init'].includes(action)) throw new Error('Expected start, stop or init.')
const run = (cmd, args, options = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...options })
const running = () => spawnSync('pg_ctl', ['-D', directory, 'status'], { stdio: 'ignore' }).status === 0
const local = resolve('.local')
mkdirSync(local, { mode: 0o700, recursive: true })

if (action === 'stop') {
  if (running()) run('pg_ctl', ['-D', directory, '-w', 'stop'])
  process.exit(0)
}
if (!existsSync('.env')) {
  if (existsSync('.env.local') || process.env.DATABASE_URL || existsSync(directory)) {
    throw new Error('No project .env for this local instance. Existing configuration was left untouched.')
  }
  const secret = () => randomBytes(32).toString('hex')
  writeFileSync('.env', [
    'DATABASE_URL=postgresql://' + username + ':' + secret() + '@127.0.0.1:' + port + '/' + database,
    'JWT_SECRET=' + secret(),
    'ADMIN_USERNAME=admin',
    'ADMIN_PASSWORD=Hn9_' + randomBytes(18).toString('base64url'),
    ''
  ].join('\n'), { mode: 0o600, flag: 'wx' })
}

const env = parseEnv(readFileSync('.env', 'utf8'))
const uri = new URL(env.DATABASE_URL)
if (uri.host !== '127.0.0.1:' + port || uri.username !== username || uri.pathname !== '/' + database ||
   (process.env.DATABASE_URL && process.env.DATABASE_URL !== env.DATABASE_URL)) {
  throw new Error('db:local only manages the isolated project database. Use db:deploy for other PostgreSQL servers.')
}
const client = { ...process.env, ...env, PGHOST: '127.0.0.1', PGPORT: port, PGUSER: username, PGPASSWORD: decodeURIComponent(uri.password) }
if (!existsSync(resolve(directory, 'PG_VERSION'))) {
  const passfile = resolve(local, '.init-password')
  writeFileSync(passfile, client.PGPASSWORD, { mode: 0o600, flag: 'wx' })
  try {
    run('initdb', ['-D', directory, '-U', username, '--pwfile=' + passfile, '-A', 'scram-sha-256', '-E', 'UTF8', '--locale=C'])
  } finally {
    rmSync(passfile, { force: true })
  }
}
if (!running()) {
  run('pg_ctl', ['-D', directory, '-l', resolve(local, 'postgres.log'), '-o', '-h 127.0.0.1 -p ' + port + ' -k /tmp', '-w', 'start'])
}
const exists = execFileSync('psql', ['-XAt', '-d', 'postgres', '-c', "SELECT 1 FROM pg_database WHERE datname='honest_website'"], { env: client }).toString().trim()
if (!exists) run('createdb', [database], { env: client })
console.log('Local PostgreSQL ready on 127.0.0.1:' + port)
if (action === 'init') run('npm', ['run', 'db:deploy'], { env: client })
