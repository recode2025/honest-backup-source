import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { Readable } from 'node:stream'
import { manage, requireValid } from '@/lib/api'
import { confirmPassword } from '@/lib/admin-password'

export function POST(request: Request) {
  return manage(request, '导出数据库', async user => {
    await confirmPassword(request, user)
    requireValid(process.env.DATABASE_URL, '未配置数据库', 500)
    const url = new URL(process.env.DATABASE_URL)
    const database = decodeURIComponent(url.pathname.slice(1))
    const dump = spawn('pg_dump', ['--no-owner', '--no-privileges', '--exclude-table-data="VerificationCode"'], {
      env: {
        NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, PGDATABASE: database, PGHOST: url.hostname, PGPORT: url.port || '5432',
        PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
        PGSSLMODE: url.searchParams.get('sslmode') || 'prefer', PGCONNECT_TIMEOUT: '8',
      }, stdio: ['ignore', 'pipe', 'ignore'], signal: request.signal,
    })
    const exit = once(dump, 'close').then(([code]) => code as number, () => -1)
    const start = await Promise.race([once(dump.stdout, 'readable').then(() => true, () => false), exit.then(() => false)])
    requireValid(start && dump.stdout.readableLength, '备份失败，请确认服务器已安装兼容版本的 pg_dump', 503)
    const stream = Readable.from((async function* () {
      try {
        for await (const chunk of dump.stdout) yield chunk
        if (await exit !== 0) throw new Error('Backup interrupted')
      } finally { if (dump.exitCode === null) dump.kill() }
    })())
    return new Response(Readable.toWeb(stream) as ReadableStream, { headers: {
      'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store',
      'Content-Disposition': 'attachment; filename="honest-' + new Date().toISOString().slice(0, 10) + '.sql"',
    } })
  })
}
