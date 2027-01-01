// Export a project-local PostgreSQL installation and its uploads, never the .env file.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { localConfig } from './local-config.mjs'

process.umask(0o077)
const { uploads, client } = localConfig()
const target = resolve('.local/backups')
mkdirSync(target, { recursive: true })
const folder = mkdtempSync(join(target, 'honest-'))
const dump = join(folder, 'database.dump')
execFileSync('pg_dump', [
  '-Fc', '--no-owner', '--no-privileges', '--no-password',
  '--exclude-table-data="VerificationCode"', '--file', dump,
], {
  env: client,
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
