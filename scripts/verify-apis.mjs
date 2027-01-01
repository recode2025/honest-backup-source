// Read-only regression checks for the default local deployment.
import assert from 'node:assert/strict'

const base = new URL(process.env.BASE_URL || 'http://127.0.0.1:3000')
async function get(path, status = 200) {
  const response = await fetch(new URL('/api/' + path, base), {
    redirect: 'manual', signal: AbortSignal.timeout(8000),
  })
  assert.equal(response.status, status, path)
  return response.json()
}

const settings = await get('config')
assert.ok(settings.companyName)
assert.ok(!Object.keys(settings).some(key => /^(smtp_|oss_|storage_provider)/.test(key)))

const products = await get('products')
const news = await get('news')
assert.equal(products.total, products.data.length)
assert.equal(news.total, news.data.length)
assert.ok(products.data.every(product => product.status === 'active'))
assert.ok(news.data.every(row => row.status === 'published' && Date.parse(row.date) <= Date.now()))

const publicIds = products.data.map(item => item.id).sort()
for (const locale of ['zh', 'en', 'ja']) {
  const results = await get('search?locale=' + locale)
  assert.deepEqual(results.data.map(item => item.id).sort(), publicIds)
  assert.ok(results.data.every(item => typeof item.name === 'string' && item.name.trim()))
}
console.log(`✓ ${products.total} public products, ${news.total} published articles, 3 search languages`)

const privatePaths = [
  'manager/dashboard/stats', 'manager/media', 'config?scope=admin', 'products?manage=1',
  'news?manage=1', 'users', 'inquiries', 'logs', 'oss/sign',
]
for (const path of privatePaths) await get(path, 401)
console.log(`✓ ${privatePaths.length} management endpoints require authentication`)
