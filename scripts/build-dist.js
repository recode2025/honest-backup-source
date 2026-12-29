const fs = require('node:fs')
const path = require('node:path')

// Never clean an existing deployment. Legacy dist/ may hold live uploads or
// secrets. Next clears its own build output on the next full production build.
const standalone = path.resolve('.next/standalone')
const output = path.resolve('.next/release')
const required = ['server.js', 'package.json', '.next', 'node_modules']

function copy(source, relative = '') {
  const root = path.resolve(source)
  fs.cpSync(root, path.join(output, relative), {
    recursive: true,
    errorOnExist: true,
    force: false,
    filter(file) {
      const name = path.basename(file)
      if (/^(?:\.env.*|\.private|\.git|postgres_data|\.npm-cache|\.npmrc|\.ssh|\.aws|\.DS_Store)$/i.test(name)) return false
      if (/\.(?:log|pem|key|pfx|p12|dump|sql|bak)$/i.test(name)) return false
      if (path.resolve(file) === path.resolve('public/uploads')) return false
      if (file === path.join(standalone, '.next', 'cache') || file === path.join(standalone, '.next', 'static')) return false
      // Refuse links that would accidentally ship files outside the project.
      if (fs.lstatSync(file).isSymbolicLink()) {
        throw new Error('Use npm ci or pnpm with node-linker=hoisted before packaging.')
      }
      return true
    },
  })
}

for (const name of required) {
  if (!fs.existsSync(path.join(standalone, name))) throw new Error('Missing standalone build entry: ' + name)
}
if (!fs.existsSync('.next/static') || !fs.existsSync('public')) throw new Error('Missing public or static assets')
if (fs.existsSync(output)) throw new Error('Run a clean Next.js build before packaging again.')
fs.mkdirSync(output)
for (const name of [...required, 'messages']) {
  const entry = path.join(standalone, name)
  if (fs.existsSync(entry)) copy(entry, name)
}
copy('.next/static', '.next/static')
copy('public', 'public')
copy('ecosystem.config.js', 'ecosystem.config.js')
console.log('Standalone package ready in .next/release. Inject secrets and mount media at runtime.')
