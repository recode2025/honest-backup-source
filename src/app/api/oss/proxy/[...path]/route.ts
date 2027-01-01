import { run } from '@/lib/api'
import { readOssPhoto } from '@/lib/media'

export function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return run(async () => readOssPhoto((await params).path.join('/')))
}
