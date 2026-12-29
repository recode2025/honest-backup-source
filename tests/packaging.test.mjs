import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, realpathSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

test('release contains static assets and server only, preserving legacy files and excluding runtime data', () => {
  const temp = realpathSync(tmpdir())
  const root = mkdtempSync(join(temp, 'honest-package-test-'))
  const script = fileURLToPath(new URL('../scripts/build-dist.js', import.meta.url))
  const put = key => {
    const file = join(root, key)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, key)
  }
  const run = () => spawnSync(process.execPath, [script], { cwd: root, windowsHide: true, encoding: 'utf8' })
  try {
    const server = ['server.js', 'package.json', '.next/BUILD_ID', 'node_modules/module/index.js']
    for (const name of server) put('.next/standalone/' + name)
    const assets = ['.next/static/app.js', 'public/images/part.webp', 'ecosystem.config.js']
    assets.forEach(put)
    const excluded = ['.env', '.env.production', '.private/inquiries/drawing.stl',
      'postgres_data/PG_VERSION', 'node_modules/module/.env.local', '.next/private.pem']
    for (const name of excluded) put('.next/standalone/' + name)
    put('public/uploads/old.png')
    put('.env')
    put('dist/public/uploads/keep.png')
    const build = run()
    assert.equal(build.status, 0, build.stderr)
    for (const key of [...server, ...assets]) assert.ok(existsSync(join(root, '.next/release', key)), key)
    for (const key of [...excluded, 'public/uploads/old.png']) assert.ok(!existsSync(join(root, '.next/release', key)), key)
    assert.equal(readFileSync(join(root, 'dist/public/uploads/keep.png'), 'utf8'), 'dist/public/uploads/keep.png')
    put('.next/release/.env')
    assert.notEqual(run().status, 0)
    assert.ok(existsSync(join(root, '.next/release/.env')))
  } finally {
    assert.equal(dirname(realpathSync(root)), temp)
    assert.ok(root.startsWith(join(temp, 'honest-package-test-')))
    rmSync(root, { recursive: true })
  }
})
