import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { run, requireValid } from '@/lib/api'
import { imageHeaders, uploads } from '@/lib/media'

export function GET(_: Request, { params }: { params: Promise<{ filename: string }> }) {
  return run(async () => {
    const { filename } = await params
    requireValid(/^[0-9a-f-]{36}\.webp$/.test(filename), '找不到图片', 404)
    const bytes = await readFile(path.join(uploads, filename)).catch(() => null)
    requireValid(bytes, '找不到图片', 404)
    return new Response(new Uint8Array(bytes), { headers: imageHeaders })
  })
}
