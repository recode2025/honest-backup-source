import { z } from 'zod'
import { input, manage, requireValid } from '@/lib/api'
import { siteInfo } from '@/lib/site'

export function POST(request: Request) {
  return manage(request, '提交站点链接', async () => {
    const { baiduToken, urls } = await input(request, z.object({ baiduToken: z.string().trim().min(1).max(200), urls: z.string().max(20000) }))
    const site = new URL((await siteInfo('zh')).url)
    const list = urls.split('\n').map(line => line.trim()).filter(Boolean)
    requireValid(list.length > 0 && list.length <= 100 && list.every(url => URL.canParse(url) && new URL(url).origin === site.origin), '请仅填写本站的网址，每行一条')
    const endpoint = new URL('https://data.zz.baidu.com/urls')
    endpoint.searchParams.set('site', site.origin)
    endpoint.searchParams.set('token', baiduToken)
    const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain' },
      body: list.join('\n'), redirect: 'error', signal: AbortSignal.timeout(8000) })
    requireValid(response.ok, '链接提交失败，请检查域名和令牌', 502)
    const result = await response.json()
    requireValid(!result.error, '请检查域名和令牌', 400)
    return { success: result.success || 0 }
  })
}
