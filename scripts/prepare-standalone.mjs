import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const app = '.next/standalone'
// Next includes loaded .env files in standalone output. Keep secrets on the host.
for (const entry of readdirSync(app, { recursive: true, withFileTypes: true })) {
  if (entry.name === '.env' || entry.name.startsWith('.env.')) rmSync(join(entry.parentPath, entry.name))
}
if (!existsSync(join(app, 'server.js'))) throw new Error('Missing standalone server.js. Check outputFileTracingRoot.')
for (const name of ['.local','postgres_data','postgres.log','dist','build','public/uploads','src','data','scripts']) {
  if (existsSync(join(app, name))) throw new Error('Unexpected build output: ' + name)
}
cpSync('.next/static',join(app,'.next/static'),{ recursive: true })
cpSync('public/media',join(app,'public/media'),{ recursive: true })
cpSync('ecosystem.config.js',join(app,'ecosystem.config.js'))
console.log('Standalone website prepared without local secrets or database files.')
