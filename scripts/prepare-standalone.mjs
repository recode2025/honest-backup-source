import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const app = '.next/standalone'
// Next includes loaded .env files in standalone output. Keep secrets on the host.
for (const entry of readdirSync(app)) {
  if (entry === '.env' || entry.startsWith('.env.')) rmSync(join(app,entry))
}
for (const name of ['.local','postgres_data','postgres.log','dist','build','public/uploads','src','data','scripts']) {
  if (existsSync(join(app, name))) throw new Error('Unexpected build output: ' + name)
}
cpSync('.next/static',join(app,'.next/static'),{ recursive: true })
cpSync('public/media',join(app,'public/media'),{ recursive: true })
cpSync('ecosystem.config.js',join(app,'ecosystem.config.js'))
console.log('Standalone website prepared without local secrets or database files.')
