const fs = require('node:fs')
const path = require('node:path')

const input = '.next/standalone'
const output = 'build/release'
if (!fs.existsSync(path.join(input, 'server.js')) || !fs.existsSync(path.join(input, 'public/media')) || fs.readdirSync(input).some(name => name.startsWith('.env'))) {
  throw new Error('Run npm run build before packaging.')
}
if (fs.existsSync(output)) {
  if (!fs.existsSync(path.join(output, 'server.js'))) throw new Error('Unexpected files in build/release.')
  fs.rmSync(output, { recursive: true })
}
fs.cpSync(input, output, { recursive: true, verbatimSymlinks: true })
console.log('Standalone release ready in build/release. Supply runtime configuration on the server.')
